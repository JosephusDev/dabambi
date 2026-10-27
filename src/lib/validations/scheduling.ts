/**
 * Schemas de agendamento e disponibilidade (partilhados entre browser e servidor).
 */
import { z } from "zod";
import { DIA_REGEX, HORA_REGEX, minutesOf } from "@/lib/time";

export const diaSchema = z.string().regex(DIA_REGEX, "Data inválida.");
export const horaSchema = z.string().regex(HORA_REGEX, "Hora inválida (HH:MM).");

export const consultaHorariosSchema = z.object({
  serviceId: z.uuid(),
  consultantId: z.uuid(),
  dia: diaSchema,
});

export const novaMarcacaoSchema = z.object({
  serviceId: z.uuid("Escolha um serviço."),
  consultantId: z.uuid("Escolha um consultor."),
  /** Instante de início em ISO 8601 (vem de um horário proposto pelo servidor). */
  inicio: z.iso.datetime({ offset: true, message: "Escolha um horário." }),
  modalidade: z.enum(["presencial", "videoconferencia"]),
  observacoes: z.string().trim().max(1000, "Máximo de 1000 caracteres.").optional(),
});
export type NovaMarcacaoInput = z.infer<typeof novaMarcacaoSchema>;

export const reagendarSchema = z.object({ id: z.uuid(), inicio: z.iso.datetime({ offset: true }) });
export const cancelarSchema = z.object({ id: z.uuid(), motivo: z.string().trim().max(500).optional() });
export const concluirSchema = z.object({
  id: z.uuid(),
  resumo: z.string().trim().min(5, "Descreva brevemente o atendimento.").max(4000),
});

const intervaloSchema = z
  .object({ horaInicio: horaSchema, horaFim: horaSchema })
  .refine((i) => minutesOf(i.horaFim) > minutesOf(i.horaInicio), {
    message: "A hora de fim tem de ser depois da hora de início.",
    path: ["horaFim"],
  });

/** Disponibilidade semanal: para cada dia (0–6), uma lista de intervalos que não se sobrepõem. */
export const disponibilidadeSchema = z
  .object({
    dias: z.array(z.object({ diaSemana: z.number().int().min(0).max(6), intervalos: z.array(intervaloSchema).max(6) })),
  })
  .superRefine((v, ctx) => {
    v.dias.forEach((dia, di) => {
      const ordenados = [...dia.intervalos].sort((a, b) => minutesOf(a.horaInicio) - minutesOf(b.horaInicio));
      for (let i = 1; i < ordenados.length; i++) {
        const anterior = ordenados[i - 1];
        const actual = ordenados[i];
        if (anterior && actual && minutesOf(actual.horaInicio) < minutesOf(anterior.horaFim)) {
          ctx.addIssue({ code: "custom", path: ["dias", di, "intervalos"], message: "Há intervalos sobrepostos." });
          break;
        }
      }
    });
  });
export type DisponibilidadeInput = z.infer<typeof disponibilidadeSchema>;
