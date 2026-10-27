/**
 * CT03/CT04 (serviço): marcar em horário livre fica `pendente`; horário ocupado é rejeitado,
 * incluindo pedidos concorrentes; regras de estado e de propriedade das marcações.
 */
import { beforeEach, describe, expect, test } from "bun:test";
import { eq } from "drizzle-orm";
import { luandaToDate } from "@/lib/time";
import { appointments, availabilities, clients, notifications } from "@/server/db/schema";
import { MENSAGEM_HORARIO_OCUPADO } from "@/server/db/errors";
import {
  cancelAppointment,
  canTransition,
  completeAppointment,
  confirmAppointment,
  createAppointment,
  rescheduleAppointment,
} from "@/server/services/appointments";
import { isBusinessError } from "@/server/services/errors";
import { findNextAvailableDay, getFreeSlots } from "@/server/services/slots";
import { createSchedulingFixture, createUser, db, resetDb } from "../helpers/db";

const SEG = "2026-11-02"; // segunda-feira
const TER = "2026-11-03";
const AGORA = new Date("2026-10-30T10:00:00Z"); // sexta anterior

async function setup() {
  const fx = await createSchedulingFixture();
  // Disponível às segundas, 08:00–12:00 (hora de Luanda).
  await db
    .insert(availabilities)
    .values({ consultantId: fx.consultantId, diaSemana: 1, horaInicio: "08:00", horaFim: "12:00" });
  const [cliente] = await db.select({ userId: clients.userId }).from(clients).where(eq(clients.id, fx.clientId));
  return { ...fx, clientCtx: { clientId: fx.clientId, userId: cliente?.userId ?? "" } };
}

const pedido = (fx: Awaited<ReturnType<typeof setup>>, hora: string, dia = SEG) => ({
  serviceId: fx.serviceId,
  consultantId: fx.consultantId,
  inicio: luandaToDate(dia, hora),
  modalidade: "presencial" as const,
});

async function erroDe(p: Promise<unknown>) {
  return p.then(
    () => null,
    (e: unknown) => e,
  );
}

describe("máquina de estados", () => {
  test("transições permitidas", () => {
    expect(canTransition("pendente", "confirmar")).toBe(true);
    expect(canTransition("confirmada", "concluir")).toBe(true);
    expect(canTransition("cancelada", "confirmar")).toBe(false);
    expect(canTransition("concluida", "cancelar")).toBe(false);
    expect(canTransition("pendente", "concluir")).toBe(false);
  });
});

describe("marcações", () => {
  let fx: Awaited<ReturnType<typeof setup>>;
  beforeEach(async () => {
    await resetDb();
    fx = await setup();
  });

  test("CT03: marcar em horário livre fica pendente e o horário deixa de aparecer", async () => {
    const m = await createAppointment(db, fx.clientCtx, pedido(fx, "09:00"), AGORA);
    expect(m.estado).toBe("pendente");
    expect(m.fim.getTime() - m.inicio.getTime()).toBe(60 * 60_000);

    const livres = await getFreeSlots(db, {
      consultantId: fx.consultantId,
      serviceId: fx.serviceId,
      dia: SEG,
      agora: AGORA,
    });
    const horas = livres.map((s) => s.inicio.toISOString());
    expect(horas).not.toContain(luandaToDate(SEG, "09:00").toISOString());
    expect(horas).not.toContain(luandaToDate(SEG, "08:30").toISOString());

    const avisos = await db.select().from(notifications);
    expect(avisos).toHaveLength(1); // o consultor é notificado
  });

  test("CT04: horário ocupado é rejeitado com mensagem amigável", async () => {
    await createAppointment(db, fx.clientCtx, pedido(fx, "09:00"), AGORA);
    const erro = await erroDe(createAppointment(db, fx.clientCtx, pedido(fx, "09:30"), AGORA));
    expect(isBusinessError(erro)).toBe(true);
  });

  test("CT04: pedidos concorrentes para o mesmo horário — só um é gravado", async () => {
    const resultados = await Promise.allSettled(
      Array.from({ length: 10 }, () => createAppointment(db, fx.clientCtx, pedido(fx, "10:00"), AGORA)),
    );
    const ok = resultados.filter((r) => r.status === "fulfilled");
    const falhas = resultados.filter((r): r is PromiseRejectedResult => r.status === "rejected");
    expect(ok).toHaveLength(1);
    for (const f of falhas) {
      expect(isBusinessError(f.reason)).toBe(true);
      expect([MENSAGEM_HORARIO_OCUPADO, "Este horário já não está disponível. Escolha outro."]).toContain(
        (f.reason as Error).message,
      );
    }
    expect(await db.select().from(appointments)).toHaveLength(1);
  });

  test("rejeita horários fora da disponibilidade", async () => {
    const erro = await erroDe(createAppointment(db, fx.clientCtx, pedido(fx, "09:00", TER), AGORA));
    expect(isBusinessError(erro)).toBe(true);
  });

  test("sugere a próxima data disponível quando o dia não tem vagas", async () => {
    const proxima = await findNextAvailableDay(db, {
      consultantId: fx.consultantId,
      serviceId: fx.serviceId,
      aPartirDe: TER,
      agora: AGORA,
    });
    expect(proxima).toBe("2026-11-09"); // segunda-feira seguinte
  });

  test("consultor confirma, reagenda e conclui; o cliente é notificado", async () => {
    const m = await createAppointment(db, fx.clientCtx, pedido(fx, "08:00"), AGORA);
    const ctx = { consultantId: fx.consultantId };

    await confirmAppointment(db, ctx, m.id);
    await rescheduleAppointment(db, ctx, m.id, luandaToDate(SEG, "11:00"), AGORA);
    const [reag] = await db.select().from(appointments).where(eq(appointments.id, m.id));
    expect(reag?.estado).toBe("reagendada");
    expect(reag?.inicio.toISOString()).toBe(luandaToDate(SEG, "11:00").toISOString());

    // Reagendar para o próprio horário actual não conta como conflito consigo mesma.
    await rescheduleAppointment(db, ctx, m.id, luandaToDate(SEG, "10:30"), AGORA);

    await completeAppointment(db, ctx, m.id, "Levantamento de necessidades.", new Date("2026-11-02T12:00:00Z"));
    const [fim] = await db.select().from(appointments).where(eq(appointments.id, m.id));
    expect(fim?.estado).toBe("concluida");
    expect(fim?.resumoAtendimento).toBe("Levantamento de necessidades.");

    const erro = await erroDe(cancelAppointment(db, ctx, m.id, "x"));
    expect(isBusinessError(erro)).toBe(true); // concluída não se cancela
  });

  test("um consultor não gere marcações de outro consultor", async () => {
    const m = await createAppointment(db, fx.clientCtx, pedido(fx, "08:00"), AGORA);
    const outro = await createSchedulingFixture();
    const erro = await erroDe(confirmAppointment(db, { consultantId: outro.consultantId }, m.id));
    expect(isBusinessError(erro)).toBe(true);
    const [ainda] = await db.select().from(appointments).where(eq(appointments.id, m.id));
    expect(ainda?.estado).toBe("pendente");
  });

  test("um cliente só cancela as suas marcações (clientId vem da sessão)", async () => {
    const m = await createAppointment(db, fx.clientCtx, pedido(fx, "08:00"), AGORA);
    const outroUser = await createUser("cliente", "Outro Cliente");
    const [outro] = await db
      .insert(clients)
      .values({ userId: outroUser, consentimentoEm: new Date() })
      .returning({ id: clients.id });

    const erro = await erroDe(cancelAppointment(db, { clientId: outro?.id ?? "" }, m.id, undefined, AGORA));
    expect(isBusinessError(erro)).toBe(true);

    await cancelAppointment(db, { clientId: fx.clientId }, m.id, "Imprevisto", AGORA);
    const [c] = await db.select().from(appointments).where(eq(appointments.id, m.id));
    expect(c?.estado).toBe("cancelada");
    expect(c?.observacoes).toContain("Imprevisto");

    // O horário cancelado volta a ficar livre.
    const livres = await getFreeSlots(db, {
      consultantId: fx.consultantId,
      serviceId: fx.serviceId,
      dia: SEG,
      agora: AGORA,
    });
    expect(livres.map((s) => s.inicio.toISOString())).toContain(luandaToDate(SEG, "08:00").toISOString());
  });
});
