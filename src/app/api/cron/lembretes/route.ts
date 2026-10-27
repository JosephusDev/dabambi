/**
 * GET /api/cron/lembretes — chamado pelo Vercel Cron (ver vercel.json).
 * A Vercel envia "Authorization: Bearer <CRON_SECRET>"; sem ele o pedido é recusado.
 */
import { timingSafeEqual } from "node:crypto";
import { env } from "@/env";
import { db } from "@/server/db/client";
import { sendReminders } from "@/server/services/reminders";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

/** Comparação em tempo constante (não revela, pelo tempo de resposta, quantos caracteres acertaram). */
function autorizado(header: string | null): boolean {
  if (!env.CRON_SECRET || !header) return false;
  const esperado = Buffer.from(`Bearer ${env.CRON_SECRET}`);
  const recebido = Buffer.from(header);
  return esperado.length === recebido.length && timingSafeEqual(esperado, recebido);
}

export async function GET(request: Request) {
  if (!autorizado(request.headers.get("authorization"))) {
    return Response.json({ error: "Não autorizado." }, { status: 401 });
  }
  const resultado = await sendReminders(db);
  console.warn(`[cron] lembretes para ${resultado.dia}: ${resultado.enviados}`);
  return Response.json(resultado);
}
