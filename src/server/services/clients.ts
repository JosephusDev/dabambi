/**
 * Gestão de clientes (RF03): pesquisa no servidor, ficha com histórico e edição.
 */
import { count, desc, eq, ilike, or, type SQL } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { normalizePhone } from "@/lib/validations/common";
import type { FichaClienteInput } from "@/lib/validations/management";
import type { DbOrTx } from "@/server/db/client";
import { isUniqueViolation } from "@/server/db/errors";
import {
  appointments,
  clients,
  consultants,
  conversations,
  proposals,
  serviceRequests,
  services,
  user,
} from "@/server/db/schema";
import { BusinessError } from "./errors";

export const CLIENTES_POR_PAGINA = 20;

/**
 * Pesquisa por nome, e-mail, telefone, NIF ou empresa (ILIKE com índices trigram).
 * O telefone é comparado só pelos algarismos, para "923 456" encontrar "+244923456789".
 */
export function clientSearchFilter(q: string | undefined): SQL | undefined {
  const termo = q?.trim();
  if (!termo) return undefined;
  const like = `%${termo}%`;
  const digitos = termo.replace(/\D/g, "");
  return or(
    ilike(user.name, like),
    ilike(user.email, like),
    ilike(clients.nif, like),
    ilike(clients.nomeEmpresa, like),
    digitos.length >= 3 ? ilike(user.phone, `%${digitos}%`) : undefined,
  );
}

export async function listClients(database: DbOrTx, opts: { q?: string; page: number }) {
  const page = Math.max(1, opts.page);
  const where = clientSearchFilter(opts.q);

  const [rows, [totalRow]] = await Promise.all([
    database
      .select({
        id: clients.id,
        nome: user.name,
        email: user.email,
        telefone: user.phone,
        tipo: clients.tipo,
        nomeEmpresa: clients.nomeEmpresa,
        nif: clients.nif,
        banido: user.banned,
        criadoEm: clients.criadoEm,
      })
      .from(clients)
      .innerJoin(user, eq(user.id, clients.userId))
      .where(where)
      .orderBy(desc(clients.criadoEm))
      .limit(CLIENTES_POR_PAGINA)
      .offset((page - 1) * CLIENTES_POR_PAGINA),
    database.select({ total: count() }).from(clients).innerJoin(user, eq(user.id, clients.userId)).where(where),
  ]);

  const total = totalRow?.total ?? 0;
  return {
    rows: rows.map(({ banido, ...r }) => ({ ...r, activo: !banido })),
    total,
    page,
    pageCount: Math.max(1, Math.ceil(total / CLIENTES_POR_PAGINA)),
  };
}

const consultorUser = alias(user, "consultor_user");

/** Ficha do cliente com o histórico (marcações, pedidos, propostas e conversas). */
export async function getClientDetail(database: DbOrTx, clientId: string) {
  const [ficha] = await database
    .select({
      id: clients.id,
      userId: user.id,
      nome: user.name,
      email: user.email,
      telefone: user.phone,
      banido: user.banned,
      tipo: clients.tipo,
      nomeEmpresa: clients.nomeEmpresa,
      nif: clients.nif,
      endereco: clients.endereco,
      provincia: clients.provincia,
      consentimentoEm: clients.consentimentoEm,
      criadoEm: clients.criadoEm,
    })
    .from(clients)
    .innerJoin(user, eq(user.id, clients.userId))
    .where(eq(clients.id, clientId))
    .limit(1);
  if (!ficha) return null;

  const [marcacoes, pedidos, propostas, [conversasRow]] = await Promise.all([
    database
      .select({
        id: appointments.id,
        inicio: appointments.inicio,
        estado: appointments.estado,
        modalidade: appointments.modalidade,
        servico: services.nome,
        consultor: consultorUser.name,
        resumoAtendimento: appointments.resumoAtendimento,
      })
      .from(appointments)
      .innerJoin(services, eq(services.id, appointments.serviceId))
      .innerJoin(consultants, eq(consultants.id, appointments.consultantId))
      .innerJoin(consultorUser, eq(consultorUser.id, consultants.userId))
      .where(eq(appointments.clientId, clientId))
      .orderBy(desc(appointments.inicio))
      .limit(50),
    database
      .select({
        id: serviceRequests.id,
        titulo: serviceRequests.titulo,
        estado: serviceRequests.estado,
        atualizadoEm: serviceRequests.atualizadoEm,
      })
      .from(serviceRequests)
      .where(eq(serviceRequests.clientId, clientId))
      .orderBy(desc(serviceRequests.atualizadoEm)),
    database
      .select({
        id: proposals.id,
        numero: proposals.numero,
        estado: proposals.estado,
        total: proposals.total,
        criadoEm: proposals.criadoEm,
      })
      .from(proposals)
      .where(eq(proposals.clientId, clientId))
      .orderBy(desc(proposals.criadoEm)),
    database.select({ total: count() }).from(conversations).where(eq(conversations.clientId, clientId)),
  ]);

  return { ficha, marcacoes, pedidos, propostas, totalConversas: conversasRow?.total ?? 0 };
}

/** Actualiza nome/telefone (no `user`) e os dados da ficha (em `clients`). */
export async function updateClientProfile(database: DbOrTx, clientId: string, input: FichaClienteInput) {
  const [cliente] = await database
    .select({ userId: clients.userId })
    .from(clients)
    .where(eq(clients.id, clientId))
    .limit(1);
  if (!cliente) throw new BusinessError("Cliente não encontrado.");

  try {
    await database.transaction(async (tx) => {
      await tx
        .update(user)
        .set({ name: input.nome, phone: normalizePhone(input.telefone) })
        .where(eq(user.id, cliente.userId));
      await tx
        .update(clients)
        .set({
          tipo: input.tipo,
          nomeEmpresa: input.tipo === "empresa" ? input.nomeEmpresa || null : null,
          nif: input.nif || null,
          endereco: input.endereco || null,
          provincia: input.provincia || null,
        })
        .where(eq(clients.id, clientId));
    });
  } catch (error) {
    if (isUniqueViolation(error)) throw new BusinessError("Já existe outro cliente com este NIF.");
    throw error;
  }
}

/** Verifica se um NIF já está em uso (antes de criar a conta, para não deixar contas órfãs). */
export async function isNifTaken(database: DbOrTx, nif: string | undefined, excetoClientId?: string) {
  if (!nif) return false;
  const [row] = await database.select({ id: clients.id }).from(clients).where(eq(clients.nif, nif)).limit(1);
  return Boolean(row && row.id !== excetoClientId);
}

/** clientId do utilizador (ou null). */
export async function clientIdOfUser(database: DbOrTx, userId: string) {
  const [row] = await database.select({ id: clients.id }).from(clients).where(eq(clients.userId, userId)).limit(1);
  return row?.id ?? null;
}
