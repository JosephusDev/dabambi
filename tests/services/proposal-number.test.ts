/**
 * RF09: numeração PROP-AAAA-NNNN sequencial e sem duplicados em concorrência.
 */
import { beforeEach, describe, expect, test } from "bun:test";
import { formatProposalNumber, nextProposalNumber, yearInLuanda } from "@/server/services/proposal-number";
import { db, resetDb } from "../helpers/db";

describe("numeração das propostas", () => {
  beforeEach(resetDb);

  test("formata com 4 algarismos", () => {
    expect(formatProposalNumber(2026, 7)).toBe("PROP-2026-0007");
    expect(formatProposalNumber(2026, 1234)).toBe("PROP-2026-1234");
  });

  test("usa o ano civil de Luanda (UTC+1)", () => {
    // 31/12/2026 23:30 UTC = 01/01/2027 00:30 em Luanda
    expect(yearInLuanda(new Date("2026-12-31T23:30:00Z"))).toBe(2027);
    expect(yearInLuanda(new Date("2026-12-31T22:30:00Z"))).toBe(2026);
  });

  test("é sequencial e reinicia em cada ano", async () => {
    const d2026 = new Date("2026-06-01T12:00:00Z");
    const d2027 = new Date("2027-01-10T12:00:00Z");
    expect(await nextProposalNumber(db, d2026)).toBe("PROP-2026-0001");
    expect(await nextProposalNumber(db, d2026)).toBe("PROP-2026-0002");
    expect(await nextProposalNumber(db, d2027)).toBe("PROP-2027-0001");
  });

  test("20 pedidos concorrentes recebem 20 números diferentes e consecutivos", async () => {
    const data = new Date("2026-06-01T12:00:00Z");
    const numeros = await Promise.all(
      Array.from({ length: 20 }, () => db.transaction((tx) => nextProposalNumber(tx, data))),
    );
    expect(new Set(numeros).size).toBe(20);
    const esperados = Array.from({ length: 20 }, (_, i) => formatProposalNumber(2026, i + 1));
    expect([...numeros].sort()).toEqual(esperados);
  });

  test("uma transacção que falha não consome número", async () => {
    const data = new Date("2026-06-01T12:00:00Z");
    await db
      .transaction(async (tx) => {
        await nextProposalNumber(tx, data);
        throw new Error("falha simulada");
      })
      .catch(() => undefined);
    expect(await nextProposalNumber(db, data)).toBe("PROP-2026-0001");
  });
});
