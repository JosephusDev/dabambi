/**
 * Feedback das reuniões (RF15): depois de uma marcação concluída, o cliente avalia de 1 a 5
 * e comenta. Uma avaliação por marcação (garantido pela restrição UNIQUE da BD).
 */
import { avg, count, desc, eq } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import type { DbOrTx } from "@/server/db/client";
import { isUniqueViolation } from "@/server/db/errors";
import { appointments, clients, consultants, feedback, services, user } from "@/server/db/schema";
import { BusinessError } from "./errors";
import { notify } from "./notifications";

export async function submitFeedback(
  database: DbOrTx,
  ctx: { clientId: string },
  input: { appointmentId: string; nota: number; comentario?: string },
) {
  const [m] = await database
    .select({ estado: appointments.estado, clientId: appointments.clientId, consultorUserId: consultants.userId })
    .from(appointments)
    .innerJoin(consultants, eq(consultants.id, appointments.consultantId))
    .where(eq(appointments.id, input.appointmentId))
    .limit(1);
  // Mesma mensagem para "não existe" e "é de outro cliente" (não revela marcações alheias).
  if (!m || m.clientId !== ctx.clientId) throw new BusinessError("Marcação não encontrada.");
  if (m.estado !== "concluida") throw new BusinessError("Só pode avaliar reuniões concluídas.");

  try {
    await database.insert(feedback).values({
      appointmentId: input.appointmentId,
      nota: input.nota,
      comentario: input.comentario?.trim() || null,
    });
  } catch (error) {
    if (isUniqueViolation(error)) throw new BusinessError("Esta reunião já foi avaliada. Obrigado!");
    throw error;
  }
  await notify(database, {
    userId: m.consultorUserId,
    tipo: "sistema",
    titulo: `Recebeu uma avaliação de ${input.nota}/5`,
    link: "/consultor",
  });
}

const clienteUser = alias(user, "cliente_user");
const consultorUser = alias(user, "consultor_user");

/** Avaliações para o administrador, com a média geral e por consultor. */
export async function listFeedback(database: DbOrTx) {
  const [lista, [geral], porConsultor] = await Promise.all([
    database
      .select({
        id: feedback.id,
        nota: feedback.nota,
        comentario: feedback.comentario,
        criadoEm: feedback.criadoEm,
        inicio: appointments.inicio,
        servico: services.nome,
        cliente: clienteUser.name,
        empresa: clients.nomeEmpresa,
        consultor: consultorUser.name,
      })
      .from(feedback)
      .innerJoin(appointments, eq(appointments.id, feedback.appointmentId))
      .innerJoin(services, eq(services.id, appointments.serviceId))
      .innerJoin(clients, eq(clients.id, appointments.clientId))
      .innerJoin(clienteUser, eq(clienteUser.id, clients.userId))
      .innerJoin(consultants, eq(consultants.id, appointments.consultantId))
      .innerJoin(consultorUser, eq(consultorUser.id, consultants.userId))
      .orderBy(desc(feedback.criadoEm))
      .limit(200),
    database.select({ media: avg(feedback.nota), total: count() }).from(feedback),
    database
      .select({ consultor: consultorUser.name, media: avg(feedback.nota), total: count() })
      .from(feedback)
      .innerJoin(appointments, eq(appointments.id, feedback.appointmentId))
      .innerJoin(consultants, eq(consultants.id, appointments.consultantId))
      .innerJoin(consultorUser, eq(consultorUser.id, consultants.userId))
      .groupBy(consultorUser.name),
  ]);
  return {
    lista,
    media: geral?.media ? Number(geral.media) : null,
    total: geral?.total ?? 0,
    porConsultor: porConsultor.map((c) => ({ ...c, media: c.media ? Number(c.media) : 0 })),
  };
}

/** Ids das marcações do cliente que já têm avaliação (para mostrar "Avaliar" só nas restantes). */
export async function ratedAppointmentIds(database: DbOrTx, clientId: string) {
  const rows = await database
    .select({ id: feedback.appointmentId, nota: feedback.nota })
    .from(feedback)
    .innerJoin(appointments, eq(appointments.id, feedback.appointmentId))
    .where(eq(appointments.clientId, clientId));
  return new Map(rows.map((r) => [r.id, r.nota]));
}
