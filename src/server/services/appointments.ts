/**
 * Regras de negócio das marcações (RF05 e RF06).
 *
 * Todas as funções recebem um contexto DERIVADO DA SESSÃO (clientId ou consultantId) e
 * filtram por ele — um cliente nunca altera marcações de outro, um consultor só gere a sua agenda.
 */
import { randomUUID } from "node:crypto";
import { and, asc, desc, eq, gte, ilike, inArray, lt, or, sql, type SQL } from "drizzle-orm";
import { formatDateTime } from "@/lib/format";
import { toLuandaDay } from "@/lib/time";
import type { DbOrTx } from "@/server/db/client";
import { isOverlapViolation, MENSAGEM_HORARIO_OCUPADO, withDeadlockRetry } from "@/server/db/errors";
import { alias } from "drizzle-orm/pg-core";
import { appointments, clients, consultants, services, user } from "@/server/db/schema";
import type { EstadoMarcacao, Modalidade } from "@/server/db/schema/enums";
import { BusinessError } from "./errors";
import { notify } from "./notifications";
import { getFreeSlots } from "./slots";

// ───────────────────────── Máquina de estados ─────────────────────────

export type AccaoMarcacao = "confirmar" | "reagendar" | "cancelar" | "concluir";

/** Estados a partir dos quais cada acção é permitida. */
const TRANSICOES: Record<AccaoMarcacao, readonly EstadoMarcacao[]> = {
  confirmar: ["pendente", "reagendada"],
  reagendar: ["pendente", "confirmada", "reagendada"],
  cancelar: ["pendente", "confirmada", "reagendada"],
  concluir: ["confirmada", "reagendada"],
};

export function canTransition(estado: EstadoMarcacao, accao: AccaoMarcacao): boolean {
  return TRANSICOES[accao].includes(estado);
}

export const ESTADOS_ACTIVOS: readonly EstadoMarcacao[] = ["pendente", "confirmada", "reagendada"];

// ───────────────────────── Criação (cliente) ─────────────────────────

export type NovaMarcacao = {
  serviceId: string;
  consultantId: string;
  inicio: Date;
  modalidade: Modalidade;
  observacoes?: string;
};

function novoLinkVideo(): string {
  // Sala Jitsi Meet: gratuita, sem conta e sem dependência de outro serviço.
  return `https://meet.jit.si/dabambi-${randomUUID().slice(0, 8)}`;
}

/** Cria a marcação (estado `pendente`) depois de confirmar que o horário está livre. */
export async function createAppointment(
  database: DbOrTx,
  ctx: { clientId: string; userId: string },
  input: NovaMarcacao,
  agora: Date = new Date(),
) {
  const dia = toLuandaDay(input.inicio);
  const livres = await getFreeSlots(database, {
    consultantId: input.consultantId,
    serviceId: input.serviceId,
    dia,
    agora,
  });
  const slot = livres.find((s) => s.inicio.getTime() === input.inicio.getTime());
  if (!slot) throw new BusinessError("Este horário já não está disponível. Escolha outro.");

  try {
    // withDeadlockRetry: ver src/server/db/errors.ts (inserções concorrentes no mesmo horário).
    const [criada] = await withDeadlockRetry(() =>
      database
        .insert(appointments)
        .values({
          clientId: ctx.clientId,
          consultantId: input.consultantId,
          serviceId: input.serviceId,
          inicio: slot.inicio,
          fim: slot.fim,
          modalidade: input.modalidade,
          linkVideo: input.modalidade === "videoconferencia" ? novoLinkVideo() : null,
          observacoes: input.observacoes?.trim() || null,
        })
        .returning(),
    );
    if (!criada) throw new Error("Falha ao gravar a marcação.");

    const [consultor] = await database
      .select({ userId: consultants.userId })
      .from(consultants)
      .where(eq(consultants.id, input.consultantId));
    if (consultor) {
      await notify(database, {
        userId: consultor.userId,
        tipo: "marcacao",
        titulo: `Nova marcação pendente para ${formatDateTime(criada.inicio)}`,
        link: "/consultor",
      });
    }
    return criada;
  } catch (error) {
    // Dois pedidos para o mesmo horário: a BD aceita um e rejeita o outro.
    if (isOverlapViolation(error)) throw new BusinessError(MENSAGEM_HORARIO_OCUPADO);
    throw error;
  }
}

// ───────────────────────── Acções do consultor ─────────────────────────

async function loadForConsultant(database: DbOrTx, consultantId: string, id: string) {
  const [m] = await database
    .select({ a: appointments, clienteUserId: clients.userId })
    .from(appointments)
    .innerJoin(clients, eq(clients.id, appointments.clientId))
    .where(and(eq(appointments.id, id), eq(appointments.consultantId, consultantId)))
    .limit(1);
  if (!m) throw new BusinessError("Marcação não encontrada.");
  return m;
}

function assertTransition(estado: EstadoMarcacao, accao: AccaoMarcacao) {
  if (!canTransition(estado, accao)) {
    throw new BusinessError(`Não é possível ${accao} uma marcação no estado "${estado}".`);
  }
}

export async function confirmAppointment(database: DbOrTx, ctx: { consultantId: string }, id: string) {
  const { a, clienteUserId } = await loadForConsultant(database, ctx.consultantId, id);
  assertTransition(a.estado, "confirmar");
  await database.update(appointments).set({ estado: "confirmada" }).where(eq(appointments.id, id));
  await notify(database, {
    userId: clienteUserId,
    tipo: "marcacao",
    titulo: `A sua reunião de ${formatDateTime(a.inicio)} foi confirmada`,
    link: "/cliente/marcacoes",
  });
}

export async function rescheduleAppointment(
  database: DbOrTx,
  ctx: { consultantId: string },
  id: string,
  novoInicio: Date,
  agora: Date = new Date(),
) {
  const { a, clienteUserId } = await loadForConsultant(database, ctx.consultantId, id);
  assertTransition(a.estado, "reagendar");

  const livres = await getFreeSlots(database, {
    consultantId: ctx.consultantId,
    serviceId: a.serviceId,
    dia: toLuandaDay(novoInicio),
    ignorarMarcacaoId: id,
    agora,
  });
  const slot = livres.find((s) => s.inicio.getTime() === novoInicio.getTime());
  if (!slot) throw new BusinessError("O novo horário não está disponível.");

  try {
    await withDeadlockRetry(() =>
      database
        .update(appointments)
        .set({ inicio: slot.inicio, fim: slot.fim, estado: "reagendada", lembreteEnviadoEm: null })
        .where(eq(appointments.id, id)),
    );
  } catch (error) {
    if (isOverlapViolation(error)) throw new BusinessError(MENSAGEM_HORARIO_OCUPADO);
    throw error;
  }
  await notify(database, {
    userId: clienteUserId,
    tipo: "marcacao",
    titulo: `A sua reunião foi reagendada para ${formatDateTime(slot.inicio)}`,
    link: "/cliente/marcacoes",
  });
}

export async function completeAppointment(
  database: DbOrTx,
  ctx: { consultantId: string },
  id: string,
  resumo: string,
  agora: Date = new Date(),
) {
  const { a, clienteUserId } = await loadForConsultant(database, ctx.consultantId, id);
  assertTransition(a.estado, "concluir");
  if (a.inicio > agora) throw new BusinessError("Só pode concluir uma reunião depois de ela começar.");
  await database
    .update(appointments)
    .set({ estado: "concluida", resumoAtendimento: resumo.trim() })
    .where(eq(appointments.id, id));
  await notify(database, {
    userId: clienteUserId,
    tipo: "marcacao",
    titulo: "Reunião concluída — obrigado pela sua confiança",
    link: "/cliente/marcacoes",
  });
}

/** Cancelamento pelo consultor (de uma marcação sua) ou pelo cliente (de uma marcação sua, futura). */
export async function cancelAppointment(
  database: DbOrTx,
  ctx: { consultantId: string } | { clientId: string },
  id: string,
  motivo: string | undefined,
  agora: Date = new Date(),
) {
  const porCliente = "clientId" in ctx;
  const [m] = await database
    .select({ a: appointments, clienteUserId: clients.userId, consultorUserId: consultants.userId })
    .from(appointments)
    .innerJoin(clients, eq(clients.id, appointments.clientId))
    .innerJoin(consultants, eq(consultants.id, appointments.consultantId))
    .where(
      and(
        eq(appointments.id, id),
        porCliente ? eq(appointments.clientId, ctx.clientId) : eq(appointments.consultantId, ctx.consultantId),
      ),
    )
    .limit(1);
  if (!m) throw new BusinessError("Marcação não encontrada.");
  assertTransition(m.a.estado, "cancelar");
  if (porCliente && m.a.inicio <= agora) throw new BusinessError("Já não é possível cancelar esta reunião.");

  const nota = motivo?.trim() ? `Cancelada ${porCliente ? "pelo cliente" : "pelo consultor"}: ${motivo.trim()}` : null;
  await database
    .update(appointments)
    .set({
      estado: "cancelada",
      // `::text`: sem o cast o PostgreSQL não consegue inferir o tipo do parâmetro dentro do concat_ws.
      observacoes: nota ? sql`concat_ws(E'\n', ${appointments.observacoes}, ${nota}::text)` : appointments.observacoes,
    })
    .where(eq(appointments.id, id));

  await notify(database, {
    userId: porCliente ? m.consultorUserId : m.clienteUserId,
    tipo: "marcacao",
    titulo: `Reunião de ${formatDateTime(m.a.inicio)} cancelada${porCliente ? " pelo cliente" : ""}`,
    link: porCliente ? "/consultor" : "/cliente/marcacoes",
  });
}

// ───────────────────────── Consultas ─────────────────────────

/** Marcações do cliente (próximas ou anteriores). */
export async function listClientAppointments(database: DbOrTx, clientId: string, quando: "proximas" | "anteriores") {
  const agora = new Date();
  const filtro =
    quando === "proximas"
      ? and(
          eq(appointments.clientId, clientId),
          gte(appointments.fim, agora),
          inArray(appointments.estado, [...ESTADOS_ACTIVOS]),
        )
      : and(
          eq(appointments.clientId, clientId),
          or(lt(appointments.fim, agora), inArray(appointments.estado, ["cancelada", "concluida"])),
        );

  return database
    .select({
      id: appointments.id,
      inicio: appointments.inicio,
      fim: appointments.fim,
      estado: appointments.estado,
      modalidade: appointments.modalidade,
      linkVideo: appointments.linkVideo,
      observacoes: appointments.observacoes,
      servico: services.nome,
      consultor: user.name,
    })
    .from(appointments)
    .innerJoin(services, eq(services.id, appointments.serviceId))
    .innerJoin(consultants, eq(consultants.id, appointments.consultantId))
    .innerJoin(user, eq(user.id, consultants.userId))
    .where(filtro)
    .orderBy(quando === "proximas" ? asc(appointments.inicio) : desc(appointments.inicio))
    .limit(100);
}

export type AgendaEvento = {
  id: string;
  inicio: Date;
  fim: Date;
  estado: EstadoMarcacao;
  modalidade: Modalidade;
  linkVideo: string | null;
  observacoes: string | null;
  resumoAtendimento: string | null;
  servico: string;
  serviceId: string;
  cliente: string;
  clienteTelefone: string | null;
  empresa: string | null;
};

/** Eventos da agenda do consultor num intervalo (para o FullCalendar). */
export async function listConsultantAgenda(
  database: DbOrTx,
  consultantId: string,
  de: Date,
  ate: Date,
): Promise<AgendaEvento[]> {
  return database
    .select({
      id: appointments.id,
      inicio: appointments.inicio,
      fim: appointments.fim,
      estado: appointments.estado,
      modalidade: appointments.modalidade,
      linkVideo: appointments.linkVideo,
      observacoes: appointments.observacoes,
      resumoAtendimento: appointments.resumoAtendimento,
      servico: services.nome,
      serviceId: services.id,
      cliente: user.name,
      clienteTelefone: user.phone,
      empresa: clients.nomeEmpresa,
    })
    .from(appointments)
    .innerJoin(services, eq(services.id, appointments.serviceId))
    .innerJoin(clients, eq(clients.id, appointments.clientId))
    .innerJoin(user, eq(user.id, clients.userId))
    .where(and(eq(appointments.consultantId, consultantId), lt(appointments.inicio, ate), gte(appointments.fim, de)))
    .orderBy(asc(appointments.inicio));
}

export const MARCACOES_POR_PAGINA = 20;

// A tabela "user" aparece duas vezes (cliente e consultor): cada uma com o seu alias.
const clienteUser = alias(user, "cliente_user");
const consultorUser = alias(user, "consultor_user");

/** Lista de todas as marcações para o administrador, com filtros no servidor. */
export async function listAllAppointments(
  database: DbOrTx,
  opts: { page: number; estado?: EstadoMarcacao; consultantId?: string; q?: string },
) {
  const page = Math.max(1, opts.page);
  const filtros: SQL[] = [];
  if (opts.estado) filtros.push(eq(appointments.estado, opts.estado));
  if (opts.consultantId) filtros.push(eq(appointments.consultantId, opts.consultantId));
  if (opts.q) {
    const termo = `%${opts.q}%`;
    const pesquisa = or(ilike(clienteUser.name, termo), ilike(clients.nomeEmpresa, termo));
    if (pesquisa) filtros.push(pesquisa);
  }
  const where = filtros.length ? and(...filtros) : undefined;

  const rows = await database
    .select({
      id: appointments.id,
      inicio: appointments.inicio,
      estado: appointments.estado,
      modalidade: appointments.modalidade,
      servico: services.nome,
      cliente: clienteUser.name,
      empresa: clients.nomeEmpresa,
      consultor: consultorUser.name,
      total: sql<number>`count(*) over()`.mapWith(Number),
    })
    .from(appointments)
    .innerJoin(services, eq(services.id, appointments.serviceId))
    .innerJoin(clients, eq(clients.id, appointments.clientId))
    .innerJoin(clienteUser, eq(clienteUser.id, clients.userId))
    .innerJoin(consultants, eq(consultants.id, appointments.consultantId))
    .innerJoin(consultorUser, eq(consultorUser.id, consultants.userId))
    .where(where)
    .orderBy(desc(appointments.inicio))
    .limit(MARCACOES_POR_PAGINA)
    .offset((page - 1) * MARCACOES_POR_PAGINA);

  const total = rows[0]?.total ?? 0;
  return { rows, total, page, pageCount: Math.max(1, Math.ceil(total / MARCACOES_POR_PAGINA)) };
}
