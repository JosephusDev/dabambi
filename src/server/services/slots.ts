/**
 * Cálculo dos horários livres (RF05).
 *
 *   horários livres = disponibilidade semanal do consultor − marcações não canceladas
 *
 * A função `computeFreeSlots` é PURA (sem BD): recebe as janelas e os intervalos ocupados
 * e devolve os horários. Assim pode ser testada exaustivamente e explicada na defesa.
 * A garantia final contra concorrência continua a ser a EXCLUSION CONSTRAINT da BD.
 */
import { and, eq, gt, lt, ne } from "drizzle-orm";
import { addDays, luandaToDate, todayInLuanda, trimSeconds, weekdayOf } from "@/lib/time";
import type { DbOrTx } from "@/server/db/client";
import { appointments, availabilities, consultants, services, user } from "@/server/db/schema";
import { BusinessError } from "./errors";

export type Intervalo = { inicio: Date; fim: Date };
export type Janela = { horaInicio: string; horaFim: string };

/** Granularidade dos horários propostos (início de 30 em 30 minutos). */
export const PASSO_MIN = 30;
/** Antecedência mínima para marcar (evita marcações "para daqui a 5 minutos"). */
export const ANTECEDENCIA_MIN = 60;

const MIN = 60_000;

export function overlaps(a: Intervalo, b: Intervalo): boolean {
  return a.inicio < b.fim && b.inicio < a.fim;
}

export function computeFreeSlots(params: {
  dia: string;
  janelas: readonly Janela[];
  ocupados: readonly Intervalo[];
  duracaoMin: number;
  agora: Date;
  passoMin?: number;
  antecedenciaMin?: number;
}): Intervalo[] {
  const { dia, janelas, ocupados, duracaoMin, agora } = params;
  const passo = (params.passoMin ?? PASSO_MIN) * MIN;
  const limite = new Date(agora.getTime() + (params.antecedenciaMin ?? ANTECEDENCIA_MIN) * MIN);
  const duracao = duracaoMin * MIN;
  const vistos = new Set<number>();
  const livres: Intervalo[] = [];

  for (const janela of janelas) {
    const inicioJanela = luandaToDate(dia, trimSeconds(janela.horaInicio)).getTime();
    const fimJanela = luandaToDate(dia, trimSeconds(janela.horaFim)).getTime();

    // A reunião inteira tem de caber dentro da janela.
    for (let t = inicioJanela; t + duracao <= fimJanela; t += passo) {
      const slot = { inicio: new Date(t), fim: new Date(t + duracao) };
      if (slot.inicio < limite) continue;
      if (ocupados.some((o) => overlaps(slot, o))) continue;
      if (vistos.has(t)) continue; // janelas sobrepostas não geram horários repetidos
      vistos.add(t);
      livres.push(slot);
    }
  }
  return livres.sort((a, b) => a.inicio.getTime() - b.inicio.getTime());
}

/** Dados necessários para calcular horários de um consultor para um serviço. */
async function loadContext(database: DbOrTx, consultantId: string, serviceId: string) {
  const [servico] = await database
    .select({ id: services.id, duracaoMin: services.duracaoMin })
    .from(services)
    .where(and(eq(services.id, serviceId), eq(services.ativo, true)))
    .limit(1);
  if (!servico) throw new BusinessError("Serviço indisponível.");

  const [consultor] = await database
    .select({ id: consultants.id })
    .from(consultants)
    .innerJoin(user, eq(user.id, consultants.userId))
    .where(and(eq(consultants.id, consultantId), eq(user.banned, false)))
    .limit(1);
  if (!consultor) throw new BusinessError("Consultor indisponível.");

  const janelas = await database
    .select({
      diaSemana: availabilities.diaSemana,
      horaInicio: availabilities.horaInicio,
      horaFim: availabilities.horaFim,
    })
    .from(availabilities)
    .where(eq(availabilities.consultantId, consultantId));

  return { duracaoMin: servico.duracaoMin, janelas };
}

async function loadBusy(database: DbOrTx, consultantId: string, de: Date, ate: Date, ignorarId?: string) {
  const filtros = [
    eq(appointments.consultantId, consultantId),
    ne(appointments.estado, "cancelada"),
    lt(appointments.inicio, ate),
    gt(appointments.fim, de),
  ];
  if (ignorarId) filtros.push(ne(appointments.id, ignorarId));
  return database
    .select({ inicio: appointments.inicio, fim: appointments.fim })
    .from(appointments)
    .where(and(...filtros));
}

export type SlotQuery = {
  consultantId: string;
  serviceId: string;
  dia: string;
  /** Ao reagendar, a própria marcação não conta como ocupada. */
  ignorarMarcacaoId?: string;
  agora?: Date;
};

/** Horários livres de um consultor num dia. */
export async function getFreeSlots(database: DbOrTx, q: SlotQuery): Promise<Intervalo[]> {
  const agora = q.agora ?? new Date();
  const ctx = await loadContext(database, q.consultantId, q.serviceId);
  const janelas = ctx.janelas.filter((j) => j.diaSemana === weekdayOf(q.dia));
  if (janelas.length === 0) return [];
  const ocupados = await loadBusy(
    database,
    q.consultantId,
    luandaToDate(q.dia, "00:00"),
    luandaToDate(addDays(q.dia, 1), "00:00"),
    q.ignorarMarcacaoId,
  );
  return computeFreeSlots({ dia: q.dia, janelas, ocupados, duracaoMin: ctx.duracaoMin, agora });
}

/**
 * Primeiro dia (a partir de `aPartirDe`, inclusive) com pelo menos um horário livre.
 * Lê a disponibilidade e as marcações do período UMA vez e calcula os dias em memória.
 */
export async function findNextAvailableDay(
  database: DbOrTx,
  q: Omit<SlotQuery, "dia"> & { aPartirDe: string; maxDias?: number },
): Promise<string | null> {
  const agora = q.agora ?? new Date();
  const maxDias = q.maxDias ?? 60;
  const inicio = q.aPartirDe < todayInLuanda(agora) ? todayInLuanda(agora) : q.aPartirDe;
  const ctx = await loadContext(database, q.consultantId, q.serviceId);
  if (ctx.janelas.length === 0) return null;

  const ocupados = await loadBusy(
    database,
    q.consultantId,
    luandaToDate(inicio, "00:00"),
    luandaToDate(addDays(inicio, maxDias), "00:00"),
    q.ignorarMarcacaoId,
  );

  for (let i = 0; i < maxDias; i++) {
    const dia = addDays(inicio, i);
    const janelas = ctx.janelas.filter((j) => j.diaSemana === weekdayOf(dia));
    if (janelas.length === 0) continue;
    const livres = computeFreeSlots({ dia, janelas, ocupados, duracaoMin: ctx.duracaoMin, agora });
    if (livres.length > 0) return dia;
  }
  return null;
}

/** Dias da semana (0–6) em que o consultor tem disponibilidade (para desactivar dias no calendário). */
export async function getWorkingWeekdays(database: DbOrTx, consultantId: string): Promise<number[]> {
  const rows = await database
    .selectDistinct({ diaSemana: availabilities.diaSemana })
    .from(availabilities)
    .where(eq(availabilities.consultantId, consultantId));
  return rows.map((r) => r.diaSemana).sort();
}
