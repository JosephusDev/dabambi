/**
 * Moeda em Kwanza e datas no fuso de Luanda (a BD guarda UTC).
 */
import { describe, expect, test } from "bun:test";
import { formatDate, formatKz, formatTime, initials } from "@/lib/format";

describe("formatação", () => {
  test("Kwanza com Intl pt-AO", () => {
    const s = formatKz("150000.00");
    expect(s).toContain("150");
    expect(s).toMatch(/Kz|AOA/);
    expect(formatKz("abc")).toBe(formatKz(0));
  });

  test("converte UTC para a hora de Luanda (UTC+1)", () => {
    const d = new Date("2026-10-22T07:00:00Z");
    expect(formatTime(d)).toBe("08:00");
    // 23:30 UTC já é o dia seguinte em Luanda
    expect(formatDate(new Date("2026-10-22T23:30:00Z"))).toBe("23/10/2026");
  });

  test("iniciais para avatares", () => {
    expect(initials("Teresa Lukeni Mbala")).toBe("TM");
    expect(initials("Kiala")).toBe("K");
  });
});
