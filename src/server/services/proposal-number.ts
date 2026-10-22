/**
 * Numeração sequencial das propostas: PROP-AAAA-NNNN (reinicia em cada ano).
 */
import { sql } from "drizzle-orm";
import type { DbOrTx } from "@/server/db/client";
import { proposalCounters } from "@/server/db/schema";
import { TIMEZONE } from "@/lib/format";

export function formatProposalNumber(ano: number, sequencial: number): string {
  return `PROP-${ano}-${String(sequencial).padStart(4, "0")}`;
}

/** Ano civil em Luanda (às 00:30 de 1 de Janeiro em Luanda ainda é 31/12 em UTC). */
export function yearInLuanda(date: Date): number {
  return Number(new Intl.DateTimeFormat("en-US", { timeZone: TIMEZONE, year: "numeric" }).format(date));
}

/**
 * Reserva o próximo número do ano.
 * Deve ser chamado DENTRO da transacção que cria a proposta: o UPSERT bloqueia a linha
 * do ano até ao commit, por isso pedidos concorrentes ficam em fila e nunca repetem números;
 * se a transacção falhar, o incremento é desfeito (não ficam buracos).
 */
export async function nextProposalNumber(tx: DbOrTx, now: Date = new Date()): Promise<string> {
  const ano = yearInLuanda(now);
  const [row] = await tx
    .insert(proposalCounters)
    .values({ ano, ultimo: 1 })
    .onConflictDoUpdate({ target: proposalCounters.ano, set: { ultimo: sql`${proposalCounters.ultimo} + 1` } })
    .returning({ ultimo: proposalCounters.ultimo });
  if (!row) throw new Error("Não foi possível reservar o número da proposta.");
  return formatProposalNumber(ano, row.ultimo);
}
