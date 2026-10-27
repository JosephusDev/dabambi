/**
 * Notificações internas (sino). No MVP substituem os e-mails (RF07).
 */
import { and, count, desc, eq } from "drizzle-orm";
import type { DbOrTx } from "@/server/db/client";
import { notifications } from "@/server/db/schema";
import type { TipoNotificacao } from "@/server/db/schema/enums";

export type NovaNotificacao = { userId: string; tipo: TipoNotificacao; titulo: string; link?: string };

export async function notify(database: DbOrTx, ...items: NovaNotificacao[]) {
  if (items.length === 0) return;
  await database.insert(notifications).values(items.map((n) => ({ ...n, link: n.link ?? null })));
}

export async function listNotifications(database: DbOrTx, userId: string, limite = 10) {
  const [lista, [porLer]] = await Promise.all([
    database
      .select({
        id: notifications.id,
        tipo: notifications.tipo,
        titulo: notifications.titulo,
        link: notifications.link,
        lida: notifications.lida,
        criadoEm: notifications.criadoEm,
      })
      .from(notifications)
      .where(eq(notifications.userId, userId))
      .orderBy(desc(notifications.criadoEm))
      .limit(limite),
    database
      .select({ total: count() })
      .from(notifications)
      .where(and(eq(notifications.userId, userId), eq(notifications.lida, false))),
  ]);
  return { lista, porLer: porLer?.total ?? 0 };
}

/** Marca uma (ou, sem id, todas) como lida — sempre filtrado pelo dono da notificação. */
export async function markNotificationsRead(database: DbOrTx, userId: string, id?: string) {
  await database
    .update(notifications)
    .set({ lida: true })
    .where(id ? and(eq(notifications.userId, userId), eq(notifications.id, id)) : eq(notifications.userId, userId));
}
