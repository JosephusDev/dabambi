/**
 * Disponibilidade semanal do consultor (RF06).
 */
import { asc, eq } from "drizzle-orm";
import { trimSeconds } from "@/lib/time";
import type { DisponibilidadeInput } from "@/lib/validations/scheduling";
import type { Database } from "@/server/db/client";
import { availabilities } from "@/server/db/schema";

export type Intervalo = { horaInicio: string; horaFim: string };

/** Disponibilidade agrupada por dia da semana (0–6), com horas "HH:MM". */
export async function getWeeklyAvailability(database: Database, consultantId: string) {
  const rows = await database
    .select({
      diaSemana: availabilities.diaSemana,
      horaInicio: availabilities.horaInicio,
      horaFim: availabilities.horaFim,
    })
    .from(availabilities)
    .where(eq(availabilities.consultantId, consultantId))
    .orderBy(asc(availabilities.diaSemana), asc(availabilities.horaInicio));

  const porDia: Intervalo[][] = Array.from({ length: 7 }, () => []);
  for (const r of rows) {
    porDia[r.diaSemana]?.push({ horaInicio: trimSeconds(r.horaInicio), horaFim: trimSeconds(r.horaFim) });
  }
  return porDia;
}

/**
 * Substitui toda a disponibilidade numa transacção (apaga e volta a inserir).
 * As marcações já feitas não são afectadas: a disponibilidade só limita marcações novas.
 */
export async function replaceWeeklyAvailability(database: Database, consultantId: string, input: DisponibilidadeInput) {
  await database.transaction(async (tx) => {
    await tx.delete(availabilities).where(eq(availabilities.consultantId, consultantId));
    const linhas = input.dias.flatMap((d) =>
      d.intervalos.map((i) => ({ consultantId, diaSemana: d.diaSemana, horaInicio: i.horaInicio, horaFim: i.horaFim })),
    );
    if (linhas.length > 0) await tx.insert(availabilities).values(linhas);
  });
}
