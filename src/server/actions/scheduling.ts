"use server";

/**
 * Server Actions de agendamento (cliente) e agenda (consultor).
 * Ordem em cada acção: 1) sessão e perfil  2) validação Zod  3) serviço de negócio.
 */
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { addDays, todayInLuanda, toLuandaDay } from "@/lib/time";
import {
  cancelarSchema,
  concluirSchema,
  consultaHorariosSchema,
  disponibilidadeSchema,
  novaMarcacaoSchema,
  reagendarSchema,
} from "@/lib/validations/scheduling";
import { requireClient, requireConsultant } from "@/server/auth/session";
import { db } from "@/server/db/client";
import { appointments } from "@/server/db/schema";
import {
  cancelAppointment,
  completeAppointment,
  confirmAppointment,
  createAppointment,
  listConsultantAgenda,
  rescheduleAppointment,
} from "@/server/services/appointments";
import { replaceWeeklyAvailability } from "@/server/services/availability";
import { submitFeedback } from "@/server/services/feedback";
import { BusinessError } from "@/server/services/errors";
import { findNextAvailableDay, getFreeSlots, getWorkingWeekdays } from "@/server/services/slots";
import { runAction } from "./run";

export type HorariosResposta = {
  horarios: { inicio: string; fim: string }[];
  /** Preenchido quando o dia pedido não tem vagas. */
  proximaData: string | null;
};

/** Horários livres de um dia; se não houver, sugere a próxima data com vagas. */
async function horariosComSugestao(q: {
  consultantId: string;
  serviceId: string;
  dia: string;
  ignorarMarcacaoId?: string;
}) {
  const livres = await getFreeSlots(db, q);
  const horarios = livres.map((s) => ({ inicio: s.inicio.toISOString(), fim: s.fim.toISOString() }));
  const proximaData =
    horarios.length === 0 ? await findNextAvailableDay(db, { ...q, aPartirDe: addDays(q.dia, 1) }) : null;
  return { horarios, proximaData } satisfies HorariosResposta;
}

// ───────────────────────── Cliente ─────────────────────────

export async function getSlotsAction(input: unknown) {
  await requireClient();
  return runAction(consultaHorariosSchema, input, (q) => horariosComSugestao(q));
}

const diasSchema = z.object({ consultantId: z.uuid() });

/** Dias da semana com disponibilidade (o calendário desactiva os restantes). */
export async function getWorkingDaysAction(input: unknown) {
  await requireClient();
  return runAction(diasSchema, input, ({ consultantId }) => getWorkingWeekdays(db, consultantId));
}

export async function createAppointmentAction(input: unknown) {
  const ctx = await requireClient();
  return runAction(
    novaMarcacaoSchema,
    input,
    async (d) => {
      const m = await createAppointment(db, ctx, { ...d, inicio: new Date(d.inicio) });
      revalidatePath("/cliente");
      revalidatePath("/cliente/marcacoes");
      return { id: m.id, inicio: m.inicio.toISOString(), linkVideo: m.linkVideo };
    },
    "Marcação registada. Aguarde a confirmação do consultor.",
  );
}

export async function cancelMyAppointmentAction(input: unknown) {
  const ctx = await requireClient();
  return runAction(
    cancelarSchema,
    input,
    async ({ id, motivo }) => {
      await cancelAppointment(db, { clientId: ctx.clientId }, id, motivo);
      revalidatePath("/cliente/marcacoes");
      revalidatePath("/cliente");
    },
    "Marcação cancelada.",
  );
}

// ───────────────────────── Consultor ─────────────────────────

const intervaloSchema = z.object({ de: z.iso.datetime({ offset: true }), ate: z.iso.datetime({ offset: true }) });

/** Eventos da agenda no intervalo visível do calendário. */
export async function getAgendaAction(input: unknown) {
  const ctx = await requireConsultant();
  return runAction(intervaloSchema, input, async ({ de, ate }) => {
    const eventos = await listConsultantAgenda(db, ctx.consultantId, new Date(de), new Date(ate));
    return eventos.map((e) => ({ ...e, inicio: e.inicio.toISOString(), fim: e.fim.toISOString() }));
  });
}

const reagendarHorariosSchema = z.object({ id: z.uuid(), dia: consultaHorariosSchema.shape.dia });

/** Horários livres para reagendar uma marcação do próprio consultor (ignora a própria marcação). */
export async function getRescheduleSlotsAction(input: unknown) {
  const ctx = await requireConsultant();
  return runAction(reagendarHorariosSchema, input, async ({ id, dia }) => {
    const [m] = await db
      .select({ serviceId: appointments.serviceId })
      .from(appointments)
      .where(and(eq(appointments.id, id), eq(appointments.consultantId, ctx.consultantId)))
      .limit(1);
    if (!m) throw new BusinessError("Marcação não encontrada.");
    return horariosComSugestao({
      consultantId: ctx.consultantId,
      serviceId: m.serviceId,
      dia: dia < todayInLuanda() ? todayInLuanda() : dia,
      ignorarMarcacaoId: id,
    });
  });
}

const idSchema = z.object({ id: z.uuid() });

function revalidarAgenda() {
  revalidatePath("/consultor");
  revalidatePath("/admin/marcacoes");
}

export async function confirmAppointmentAction(input: unknown) {
  const ctx = await requireConsultant();
  return runAction(
    idSchema,
    input,
    async ({ id }) => {
      await confirmAppointment(db, ctx, id);
      revalidarAgenda();
    },
    "Marcação confirmada.",
  );
}

export async function rescheduleAppointmentAction(input: unknown) {
  const ctx = await requireConsultant();
  return runAction(
    reagendarSchema,
    input,
    async ({ id, inicio }) => {
      await rescheduleAppointment(db, ctx, id, new Date(inicio));
      revalidarAgenda();
      return { dia: toLuandaDay(new Date(inicio)) };
    },
    "Marcação reagendada.",
  );
}

export async function cancelAppointmentAction(input: unknown) {
  const ctx = await requireConsultant();
  return runAction(
    cancelarSchema,
    input,
    async ({ id, motivo }) => {
      await cancelAppointment(db, ctx, id, motivo);
      revalidarAgenda();
    },
    "Marcação cancelada.",
  );
}

export async function completeAppointmentAction(input: unknown) {
  const ctx = await requireConsultant();
  return runAction(
    concluirSchema,
    input,
    async ({ id, resumo }) => {
      await completeAppointment(db, ctx, id, resumo);
      revalidarAgenda();
    },
    "Atendimento registado.",
  );
}

export async function saveAvailabilityAction(input: unknown) {
  const ctx = await requireConsultant();
  return runAction(
    disponibilidadeSchema,
    input,
    async (d) => {
      await replaceWeeklyAvailability(db, ctx.consultantId, d);
      revalidatePath("/consultor/disponibilidade");
    },
    "Disponibilidade guardada.",
  );
}

// ───────────────────────── Feedback (RF15) ─────────────────────────

const feedbackSchema = z.object({
  appointmentId: z.uuid(),
  nota: z.number().int().min(1, "Escolha uma nota de 1 a 5.").max(5),
  comentario: z.string().trim().max(1000).optional(),
});

/** O cliente avalia uma reunião SUA concluída (o clientId vem da sessão). */
export async function submitFeedbackAction(input: unknown) {
  const ctx = await requireClient();
  return runAction(
    feedbackSchema,
    input,
    async (d) => {
      await submitFeedback(db, ctx, d);
      revalidatePath("/cliente/marcacoes");
    },
    "Obrigado pela sua avaliação!",
  );
}
