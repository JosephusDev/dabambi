/**
 * RF05: horários livres = disponibilidade semanal − marcações não canceladas.
 * Testes da função PURA (sem BD) e das datas de Luanda.
 */
import { describe, expect, test } from "bun:test";
import { addDays, luandaToDate, toLuandaDay, toLuandaTime, weekdayOf } from "@/lib/time";
import { computeFreeSlots } from "@/server/services/slots";

const DIA = "2026-11-02"; // segunda-feira
const ONTEM = new Date("2026-11-01T12:00:00Z");
const horas = (slots: { inicio: Date }[]) => slots.map((s) => toLuandaTime(s.inicio));

describe("datas em Luanda (UTC+1)", () => {
  test("converte hora local para UTC e de volta", () => {
    const d = luandaToDate(DIA, "09:00");
    expect(d.toISOString()).toBe("2026-11-02T08:00:00.000Z");
    expect(toLuandaTime(d)).toBe("09:00");
    expect(toLuandaDay(new Date("2026-11-02T23:30:00Z"))).toBe("2026-11-03");
  });

  test("dia da semana e soma de dias", () => {
    expect(weekdayOf(DIA)).toBe(1);
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });
});

describe("computeFreeSlots", () => {
  const base = { dia: DIA, duracaoMin: 60, agora: ONTEM, ocupados: [] as { inicio: Date; fim: Date }[] };

  test("gera horários de 30 em 30 min em que a reunião inteira cabe na janela", () => {
    const slots = computeFreeSlots({ ...base, janelas: [{ horaInicio: "08:00", horaFim: "10:00" }] });
    expect(horas(slots)).toEqual(["08:00", "08:30", "09:00"]);
  });

  test("aceita horas com segundos (formato da coluna time)", () => {
    const slots = computeFreeSlots({ ...base, janelas: [{ horaInicio: "08:00:00", horaFim: "09:00:00" }] });
    expect(horas(slots)).toEqual(["08:00"]);
  });

  test("subtrai as marcações existentes (sobreposição parcial também ocupa)", () => {
    const slots = computeFreeSlots({
      ...base,
      janelas: [{ horaInicio: "08:00", horaFim: "12:00" }],
      ocupados: [{ inicio: luandaToDate(DIA, "09:00"), fim: luandaToDate(DIA, "10:00") }],
    });
    // 08:30 terminaria às 09:30 (choca); 09:00 e 09:30 chocam; 10:00 em diante livres.
    expect(horas(slots)).toEqual(["08:00", "10:00", "10:30", "11:00"]);
  });

  test("uma reunião que acaba às 10:00 não bloqueia o horário das 10:00", () => {
    const slots = computeFreeSlots({
      ...base,
      janelas: [{ horaInicio: "09:00", horaFim: "11:00" }],
      ocupados: [{ inicio: luandaToDate(DIA, "09:00"), fim: luandaToDate(DIA, "10:00") }],
    });
    expect(horas(slots)).toEqual(["10:00"]);
  });

  test("várias janelas no mesmo dia (manhã e tarde) e sem duplicados", () => {
    const slots = computeFreeSlots({
      ...base,
      duracaoMin: 90,
      janelas: [
        { horaInicio: "08:00", horaFim: "10:00" },
        { horaInicio: "14:00", horaFim: "16:00" },
        { horaInicio: "08:00", horaFim: "10:00" },
      ],
    });
    expect(horas(slots)).toEqual(["08:00", "08:30", "14:00", "14:30"]);
  });

  test("ignora horários no passado e dentro da antecedência mínima (60 min)", () => {
    const agora = luandaToDate(DIA, "09:10");
    const slots = computeFreeSlots({ ...base, agora, janelas: [{ horaInicio: "08:00", horaFim: "13:00" }] });
    expect(horas(slots)[0]).toBe("10:30");
  });

  test("serviço maior do que a janela não gera horários", () => {
    const slots = computeFreeSlots({ ...base, duracaoMin: 120, janelas: [{ horaInicio: "08:00", horaFim: "09:30" }] });
    expect(slots).toEqual([]);
  });

  test("sem disponibilidade não há horários", () => {
    expect(computeFreeSlots({ ...base, janelas: [] })).toEqual([]);
  });
});
