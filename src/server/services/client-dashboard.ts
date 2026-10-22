/**
 * Dados do painel do cliente. Recebe SEMPRE o clientId derivado da sessão (requireClient).
 */
import { and, asc, desc, eq, gte, inArray } from "drizzle-orm";
import type { DbOrTx } from "@/server/db/client";
import { appointments, consultants, notifications, serviceRequests, services, user } from "@/server/db/schema";

export async function getClientDashboard(database: DbOrTx, ctx: { clientId: string; userId: string }) {
  const agora = new Date();

  const [proximas, pedidos, avisos] = await Promise.all([
    database
      .select({
        id: appointments.id,
        inicio: appointments.inicio,
        estado: appointments.estado,
        modalidade: appointments.modalidade,
        servico: services.nome,
        consultor: user.name,
      })
      .from(appointments)
      .innerJoin(services, eq(services.id, appointments.serviceId))
      .innerJoin(consultants, eq(consultants.id, appointments.consultantId))
      .innerJoin(user, eq(user.id, consultants.userId))
      .where(
        and(
          eq(appointments.clientId, ctx.clientId),
          gte(appointments.inicio, agora),
          inArray(appointments.estado, ["pendente", "confirmada", "reagendada"]),
        ),
      )
      .orderBy(asc(appointments.inicio))
      .limit(5),
    database
      .select({
        id: serviceRequests.id,
        titulo: serviceRequests.titulo,
        estado: serviceRequests.estado,
        atualizadoEm: serviceRequests.atualizadoEm,
      })
      .from(serviceRequests)
      .where(eq(serviceRequests.clientId, ctx.clientId))
      .orderBy(desc(serviceRequests.atualizadoEm))
      .limit(5),
    database
      .select({
        id: notifications.id,
        titulo: notifications.titulo,
        link: notifications.link,
        criadoEm: notifications.criadoEm,
      })
      .from(notifications)
      .where(and(eq(notifications.userId, ctx.userId), eq(notifications.lida, false)))
      .orderBy(desc(notifications.criadoEm))
      .limit(5),
  ]);

  return { proximas, pedidos, avisos };
}
