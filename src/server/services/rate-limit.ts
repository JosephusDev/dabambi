/**
 * Rate limit para formulários fora do Better Auth (ex.: contacto público).
 *
 * Reutiliza a tabela `rate_limit` do Better Auth com chaves próprias ("contacto:…").
 * Um único `INSERT … ON CONFLICT DO UPDATE` é atómico: pedidos simultâneos não
 * conseguem "furar" o limite, e funciona em serverless porque o estado está na BD.
 */
import { createHash, randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import { env } from "@/env";
import type { DbOrTx } from "@/server/db/client";
import { rateLimit } from "@/server/db/schema";

export type RateLimitResult = { allowed: boolean; count: number; retryAfterSec: number };

export async function consumeRateLimit(
  database: DbOrTx,
  key: string,
  max: number,
  windowSec: number,
  now: number = Date.now(),
): Promise<RateLimitResult> {
  const windowStart = now - windowSec * 1000;
  const expirou = sql`${rateLimit.lastRequest} < ${windowStart}`;

  const [row] = await database
    .insert(rateLimit)
    .values({ id: randomUUID(), key, count: 1, lastRequest: now })
    .onConflictDoUpdate({
      target: rateLimit.key,
      set: {
        // Janela expirada → recomeça a contar; caso contrário incrementa.
        count: sql`CASE WHEN ${expirou} THEN 1 ELSE ${rateLimit.count} + 1 END`,
        lastRequest: sql`CASE WHEN ${expirou} THEN ${now} ELSE ${rateLimit.lastRequest} END`,
      },
    })
    .returning({ count: rateLimit.count, lastRequest: rateLimit.lastRequest });

  const count = row?.count ?? 1;
  const inicioJanela = row?.lastRequest ?? now;
  const retryAfterSec = Math.max(0, Math.ceil((inicioJanela + windowSec * 1000 - now) / 1000));
  return { allowed: count <= max, count, retryAfterSec };
}

/**
 * Identificador do visitante para o rate limit: hash do IP com o segredo da aplicação.
 * Não guardamos o IP em claro (minimização de dados, Lei n.º 22/11).
 */
export function hashClientIp(ip: string | null | undefined): string {
  return createHash("sha256")
    .update(`${ip ?? "desconhecido"}:${env.BETTER_AUTH_SECRET}`)
    .digest("hex")
    .slice(0, 32);
}

/** Primeiro IP do cabeçalho x-forwarded-for (definido pela Vercel). */
export function ipFromHeaders(h: Headers): string | null {
  const forwarded = h.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() ?? null;
  return h.get("x-real-ip");
}
