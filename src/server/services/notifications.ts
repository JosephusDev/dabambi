/**
 * Notificações internas (sino). No MVP substituem os e-mails.
 */
import type { DbOrTx } from "@/server/db/client";
import { notifications } from "@/server/db/schema";
import type { TipoNotificacao } from "@/server/db/schema/enums";

export type NovaNotificacao = { userId: string; tipo: TipoNotificacao; titulo: string; link?: string };

export async function notify(database: DbOrTx, ...items: NovaNotificacao[]) {
  if (items.length === 0) return;
  await database.insert(notifications).values(items.map((n) => ({ ...n, link: n.link ?? null })));
}
