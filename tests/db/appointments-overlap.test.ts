/**
 * CT04 (camada de dados): a BD rejeita marcações sobrepostas do mesmo consultor,
 * incluindo dois pedidos CONCORRENTES para o mesmo horário.
 */
import { beforeEach, describe, expect, test } from "bun:test";
import { eq } from "drizzle-orm";
import { appointments } from "@/server/db/schema";
import { isOverlapViolation } from "@/server/db/errors";
import { createSchedulingFixture, db, resetDb } from "../helpers/db";

const H = (iso: string) => new Date(iso);

describe("protecção contra sobreposição de marcações", () => {
  let fx: Awaited<ReturnType<typeof createSchedulingFixture>>;

  beforeEach(async () => {
    await resetDb();
    fx = await createSchedulingFixture();
  });

  const marcar = (inicio: string, fim: string, consultantId = fx.consultantId) =>
    db.insert(appointments).values({
      clientId: fx.clientId,
      consultantId,
      serviceId: fx.serviceId,
      inicio: H(inicio),
      fim: H(fim),
      modalidade: "presencial",
    });

  test("nova marcação nasce com o estado pendente", async () => {
    const [m] = await marcar("2026-11-02T08:00:00Z", "2026-11-02T09:00:00Z").returning();
    expect(m?.estado).toBe("pendente");
  });

  test("rejeita sobreposição parcial com erro de exclusão (23P01)", async () => {
    await marcar("2026-11-02T08:00:00Z", "2026-11-02T09:00:00Z");
    const erro = await marcar("2026-11-02T08:30:00Z", "2026-11-02T09:30:00Z").then(
      () => null,
      (e: unknown) => e,
    );
    expect(erro).not.toBeNull();
    expect(isOverlapViolation(erro)).toBe(true);
  });

  test("permite marcações encostadas (uma acaba às 09:00, outra começa às 09:00)", async () => {
    await marcar("2026-11-02T08:00:00Z", "2026-11-02T09:00:00Z");
    await marcar("2026-11-02T09:00:00Z", "2026-11-02T10:00:00Z");
    const todas = await db.select().from(appointments);
    expect(todas).toHaveLength(2);
  });

  test("uma marcação cancelada liberta o horário", async () => {
    const [m] = await marcar("2026-11-02T08:00:00Z", "2026-11-02T09:00:00Z").returning();
    await db
      .update(appointments)
      .set({ estado: "cancelada" })
      .where(eq(appointments.id, (m as { id: string }).id));
    await marcar("2026-11-02T08:00:00Z", "2026-11-02T09:00:00Z");
    const activas = await db.select().from(appointments).where(eq(appointments.estado, "pendente"));
    expect(activas).toHaveLength(1);
  });

  test("dois pedidos concorrentes para o mesmo horário: só um é gravado", async () => {
    const resultados = await Promise.allSettled(
      Array.from({ length: 5 }, () => marcar("2026-11-03T10:00:00Z", "2026-11-03T11:00:00Z")),
    );
    const sucesso = resultados.filter((r) => r.status === "fulfilled");
    const falhas = resultados.filter((r): r is PromiseRejectedResult => r.status === "rejected");

    expect(sucesso).toHaveLength(1);
    expect(falhas).toHaveLength(4);
    for (const f of falhas) expect(isOverlapViolation(f.reason)).toBe(true);
  });

  test("consultores diferentes podem ter reuniões à mesma hora", async () => {
    const outro = await createSchedulingFixture();
    await marcar("2026-11-04T08:00:00Z", "2026-11-04T09:00:00Z");
    await marcar("2026-11-04T08:00:00Z", "2026-11-04T09:00:00Z", outro.consultantId);
    const todas = await db.select().from(appointments);
    expect(todas).toHaveLength(2);
  });
});
