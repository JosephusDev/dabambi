/**
 * RF09: totais das propostas calculados em cêntimos inteiros.
 */
import { describe, expect, test } from "bun:test";
import { fromCents, lineTotalCents, proposalTotalCents, toCents } from "@/lib/money";

describe("aritmética monetária", () => {
  test("converte de e para cêntimos sem erros de vírgula flutuante", () => {
    expect(toCents("1500.5")).toBe(150050n);
    expect(toCents("0.10") + toCents("0.20")).toBe(toCents("0.30"));
    expect(fromCents(150050n)).toBe("1500.50");
    expect(fromCents(5n)).toBe("0.05");
    expect(toCents(95000)).toBe(9500000n);
  });

  test("total da linha aplica quantidade e desconto percentual", () => {
    expect(lineTotalCents(2, "120000.00", "10")).toBe(21600000n); // 216 000,00
    expect(lineTotalCents(3, "95000.00", "5")).toBe(27075000n); // 270 750,00
    expect(lineTotalCents(1, "100.00", "0")).toBe(10000n);
  });

  test("arredonda ao cêntimo (meio para cima)", () => {
    // 1 × 0,05 × (1 − 50%) = 0,025 → 0,03
    expect(lineTotalCents(1, "0.05", "50")).toBe(3n);
  });

  test("soma as linhas da proposta", () => {
    const total = proposalTotalCents([
      { quantidade: 1, precoUnitario: "150000.00", desconto: "0" },
      { quantidade: 2, precoUnitario: "120000.00", desconto: "10" },
    ]);
    expect(fromCents(total)).toBe("366000.00");
  });

  test("rejeita quantidades e descontos inválidos", () => {
    expect(() => lineTotalCents(0, "100")).toThrow();
    expect(() => lineTotalCents(1.5, "100")).toThrow();
    expect(() => lineTotalCents(1, "100", "101")).toThrow();
    expect(() => toCents("abc")).toThrow();
  });
});
