/**
 * Lembretes das reuniões (RF07), executados pelo Vercel Cron.
 *
 * Plano Hobby: o cron corre 1×/dia às 07:00 UTC (08:00 em Luanda) e avisa as reuniões
 * do DIA SEGUINTE. No MVP o lembrete é uma notificação interna (sem e-mail).
 *
 * Idempotência: o UPDATE marca `lembrete_enviado_em` SÓ nas marcações que ainda não o têm
 * e devolve exactamente essas (RETURNING). Se o cron correr duas vezes, ou em paralelo,
 * nenhuma marcação recebe dois lembretes.
 */
import { sql } from "drizzle-orm";
import { formatTime } from "@/lib/format";
import { addDays, luandaToDate, todayInLuanda } from "@/lib/time";
import type { DbOrTx } from "@/server/db/client";
import { notify } from "./notifications";

export async function sendReminders(database: DbOrTx, agora: Date = new Date()) {
  const amanha = addDays(todayInLuanda(agora), 1);
  const de = luandaToDate(amanha, "00:00");
  const ate = luandaToDate(addDays(amanha, 1), "00:00");

  const marcadas = await database.execute<{
    id: string;
    inicio: Date;
    servico: string;
    cliente_user_id: string;
    consultor_user_id: string;
  }>(sql`
    update appointments a
       set lembrete_enviado_em = now()
      from services s, clients c, consultants k
     where s.id = a.service_id and c.id = a.client_id and k.id = a.consultant_id
       and a.estado in ('confirmada', 'reagendada')
       and a.lembrete_enviado_em is null
       and a.inicio >= ${de.toISOString()}::timestamptz
       and a.inicio < ${ate.toISOString()}::timestamptz
    returning a.id, a.inicio, s.nome as servico, c.user_id as cliente_user_id, k.user_id as consultor_user_id
  `);

  const lista = [...marcadas];
  await notify(
    database,
    ...lista.flatMap((m) => {
      const hora = formatTime(new Date(m.inicio));
      return [
        {
          userId: m.cliente_user_id,
          tipo: "marcacao" as const,
          titulo: `Lembrete: ${m.servico} amanhã às ${hora}`,
          link: "/cliente/marcacoes",
        },
        {
          userId: m.consultor_user_id,
          tipo: "marcacao" as const,
          titulo: `Amanhã às ${hora}: ${m.servico}`,
          link: "/consultor",
        },
      ];
    }),
  );
  return { dia: amanha, enviados: lista.length };
}
