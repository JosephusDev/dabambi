/**
 * Pedidos de serviço e linha temporal (RF14): recebido → em análise → proposta enviada →
 * em execução → concluído. Cada mudança grava um evento (o histórico nunca se apaga).
 */
import { and, asc, desc, eq, inArray, isNull, or, type SQL } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { ESTADO_PEDIDO_LABEL } from "@/lib/labels";
import type { DbOrTx } from "@/server/db/client";
import { clients, consultants, serviceRequestEvents, serviceRequests, services, user } from "@/server/db/schema";
import type { EstadoPedido } from "@/server/db/schema/enums";
import { BusinessError } from "./errors";
import { notify } from "./notifications";

export const ORDEM_PEDIDO: readonly EstadoPedido[] = [
  "recebido",
  "em_analise",
  "proposta_enviada",
  "em_execucao",
  "concluido",
];

export type StaffCtx = { userId: string; role: "admin" | "consultor"; consultantId?: string };

/** O consultor vê os pedidos atribuídos a si e os ainda sem responsável; o admin vê todos. */
function staffScope(ctx: StaffCtx): SQL | undefined {
  if (ctx.role === "admin") return undefined;
  return or(eq(serviceRequests.consultantId, ctx.consultantId ?? ""), isNull(serviceRequests.consultantId));
}

/** Cria um pedido (pelo cliente, para si próprio, ou pela equipa em nome de um cliente). */
export async function createRequest(
  database: DbOrTx,
  autor: { userId: string },
  input: { clientId: string; titulo: string; descricao?: string; serviceId?: string; consultantId?: string },
) {
  return database.transaction(async (tx) => {
    const [pedido] = await tx
      .insert(serviceRequests)
      .values({
        clientId: input.clientId,
        titulo: input.titulo.trim(),
        descricao: input.descricao?.trim() || null,
        serviceId: input.serviceId ?? null,
        consultantId: input.consultantId ?? null,
      })
      .returning();
    if (!pedido) throw new Error("Falha ao criar o pedido.");
    await tx
      .insert(serviceRequestEvents)
      .values({ requestId: pedido.id, estadoNovo: "recebido", autorId: autor.userId });
    return pedido;
  });
}

/**
 * Muda o estado e regista o evento. Usado pela equipa e também automaticamente
 * (ex.: ao enviar uma proposta → "proposta enviada").
 */
export async function changeRequestStatus(
  database: DbOrTx,
  ctx: StaffCtx,
  requestId: string,
  novo: EstadoPedido,
  nota?: string,
) {
  const filtros = [eq(serviceRequests.id, requestId)];
  const scope = staffScope(ctx);
  if (scope) filtros.push(scope);
  const [pedido] = await database
    .select({
      estado: serviceRequests.estado,
      consultantId: serviceRequests.consultantId,
      clienteUserId: clients.userId,
      titulo: serviceRequests.titulo,
    })
    .from(serviceRequests)
    .innerJoin(clients, eq(clients.id, serviceRequests.clientId))
    .where(and(...filtros))
    .limit(1);
  if (!pedido) throw new BusinessError("Pedido não encontrado.");
  if (pedido.estado === novo) throw new BusinessError("O pedido já está nesse estado.");

  await database.transaction(async (tx) => {
    await tx
      .update(serviceRequests)
      .set({
        estado: novo,
        // Quem trata o pedido sem responsável passa a ser o responsável.
        consultantId: pedido.consultantId ?? ctx.consultantId ?? null,
      })
      .where(eq(serviceRequests.id, requestId));
    await tx.insert(serviceRequestEvents).values({
      requestId,
      estadoAnterior: pedido.estado,
      estadoNovo: novo,
      nota: nota?.trim() || null,
      autorId: ctx.userId,
    });
    await notify(tx, {
      userId: pedido.clienteUserId,
      tipo: "pedido",
      titulo: `Pedido "${pedido.titulo}": ${ESTADO_PEDIDO_LABEL[novo]}`,
      link: "/cliente/pedidos",
    });
  });
}

const autorUser = alias(user, "autor_user");
const consultorUser = alias(user, "consultor_user");
const clienteUser = alias(user, "cliente_user");

async function eventsFor(database: DbOrTx, ids: string[]) {
  if (ids.length === 0)
    return new Map<string, { estadoNovo: EstadoPedido; nota: string | null; criadoEm: Date; autor: string | null }[]>();
  const rows = await database
    .select({
      requestId: serviceRequestEvents.requestId,
      estadoNovo: serviceRequestEvents.estadoNovo,
      nota: serviceRequestEvents.nota,
      criadoEm: serviceRequestEvents.criadoEm,
      autor: autorUser.name,
    })
    .from(serviceRequestEvents)
    .leftJoin(autorUser, eq(autorUser.id, serviceRequestEvents.autorId))
    .where(inArray(serviceRequestEvents.requestId, ids))
    .orderBy(asc(serviceRequestEvents.criadoEm));
  const porPedido = new Map<string, typeof rows>();
  for (const r of rows) porPedido.set(r.requestId, [...(porPedido.get(r.requestId) ?? []), r]);
  return porPedido;
}

/** Pedidos de um cliente com a linha temporal (clientId vem da sessão ou da ficha). */
export async function listClientRequests(database: DbOrTx, clientId: string) {
  const pedidos = await database
    .select({
      id: serviceRequests.id,
      titulo: serviceRequests.titulo,
      descricao: serviceRequests.descricao,
      estado: serviceRequests.estado,
      criadoEm: serviceRequests.criadoEm,
      atualizadoEm: serviceRequests.atualizadoEm,
      servico: services.nome,
      consultor: consultorUser.name,
    })
    .from(serviceRequests)
    .leftJoin(services, eq(services.id, serviceRequests.serviceId))
    .leftJoin(consultants, eq(consultants.id, serviceRequests.consultantId))
    .leftJoin(consultorUser, eq(consultorUser.id, consultants.userId))
    .where(eq(serviceRequests.clientId, clientId))
    .orderBy(desc(serviceRequests.atualizadoEm));
  const eventos = await eventsFor(
    database,
    pedidos.map((p) => p.id),
  );
  return pedidos.map((p) => ({ ...p, eventos: eventos.get(p.id) ?? [] }));
}

/** Pedidos visíveis para a equipa, com filtro por estado. */
export async function listRequestsForStaff(database: DbOrTx, ctx: StaffCtx, estado?: EstadoPedido) {
  const filtros: SQL[] = [];
  const scope = staffScope(ctx);
  if (scope) filtros.push(scope);
  if (estado) filtros.push(eq(serviceRequests.estado, estado));
  const pedidos = await database
    .select({
      id: serviceRequests.id,
      titulo: serviceRequests.titulo,
      descricao: serviceRequests.descricao,
      estado: serviceRequests.estado,
      criadoEm: serviceRequests.criadoEm,
      atualizadoEm: serviceRequests.atualizadoEm,
      servico: services.nome,
      consultor: consultorUser.name,
      clientId: clients.id,
      cliente: clienteUser.name,
      empresa: clients.nomeEmpresa,
    })
    .from(serviceRequests)
    .innerJoin(clients, eq(clients.id, serviceRequests.clientId))
    .innerJoin(clienteUser, eq(clienteUser.id, clients.userId))
    .leftJoin(services, eq(services.id, serviceRequests.serviceId))
    .leftJoin(consultants, eq(consultants.id, serviceRequests.consultantId))
    .leftJoin(consultorUser, eq(consultorUser.id, consultants.userId))
    .where(filtros.length ? and(...filtros) : undefined)
    .orderBy(desc(serviceRequests.atualizadoEm))
    .limit(200);
  const eventos = await eventsFor(
    database,
    pedidos.map((p) => p.id),
  );
  return pedidos.map((p) => ({ ...p, eventos: eventos.get(p.id) ?? [] }));
}

/** Pedidos abertos de um cliente (para associar a uma proposta). */
export async function listOpenRequestsOfClient(database: DbOrTx, clientId: string) {
  return database
    .select({ id: serviceRequests.id, titulo: serviceRequests.titulo, estado: serviceRequests.estado })
    .from(serviceRequests)
    .where(
      and(
        eq(serviceRequests.clientId, clientId),
        inArray(serviceRequests.estado, ["recebido", "em_analise", "proposta_enviada"]),
      ),
    )
    .orderBy(desc(serviceRequests.criadoEm));
}
