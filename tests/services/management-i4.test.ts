/**
 * Iteração 4: painel (RF11), feedback (RF15), relatórios PDF/Excel (RF12 · CT08) e
 * lembretes do cron (RF07), incluindo idempotência e a protecção do endpoint.
 */
import { beforeEach, describe, expect, test } from "bun:test";
import ExcelJS from "exceljs";
import { eq } from "drizzle-orm";
import { GET as cronGET } from "@/app/api/cron/lembretes/route";
import { addDays, luandaToDate, todayInLuanda } from "@/lib/time";
import { appointments, feedback, notifications, proposals } from "@/server/db/schema";
import { renderReportExcel } from "@/server/excel/report-excel";
import { renderReportPdf } from "@/server/pdf/report-pdf";
import { getDashboard } from "@/server/services/dashboard";
import { isBusinessError } from "@/server/services/errors";
import { listFeedback, submitFeedback } from "@/server/services/feedback";
import { nextProposalNumber } from "@/server/services/proposal-number";
import { sendReminders } from "@/server/services/reminders";
import { buildReport } from "@/server/services/reports";
import { createSchedulingFixture, db, resetDb } from "../helpers/db";

const erroDe = (p: Promise<unknown>) =>
  p.then(
    () => null,
    (e: unknown) => e,
  );

async function marcacao(
  fx: Awaited<ReturnType<typeof createSchedulingFixture>>,
  inicio: Date,
  estado: "pendente" | "confirmada" | "concluida" | "cancelada",
) {
  const [m] = await db
    .insert(appointments)
    .values({
      clientId: fx.clientId,
      consultantId: fx.consultantId,
      serviceId: fx.serviceId,
      inicio,
      fim: new Date(inicio.getTime() + 3600_000),
      modalidade: "presencial",
      estado,
    })
    .returning({ id: appointments.id });
  return m?.id ?? "";
}

describe("painel, feedback, relatórios e lembretes", () => {
  let fx: Awaited<ReturnType<typeof createSchedulingFixture>>;
  beforeEach(async () => {
    await resetDb();
    fx = await createSchedulingFixture();
  });

  test("RF11: indicadores e séries calculados em SQL", async () => {
    const hoje = todayInLuanda();
    await marcacao(fx, luandaToDate(hoje, "09:00"), "confirmada");
    await marcacao(fx, luandaToDate(hoje, "11:00"), "cancelada");
    const numero = await nextProposalNumber(db);
    await db.insert(proposals).values({
      numero,
      clientId: fx.clientId,
      consultantId: fx.consultantId,
      estado: "aceite",
      total: "150000.00",
      validade: addDays(hoje, 30),
      respondidaEm: new Date(),
    });

    const d = await getDashboard(db);
    expect(d.kpis?.clientes).toBe(1);
    expect(d.kpis?.marcacoes_semana).toBe(1); // a cancelada não conta
    expect(d.kpis?.receita_total).toBe("150000.00");
    expect(d.mensal).toHaveLength(12);
    expect(d.mensal.at(-1)?.receita).toBe(150000);
    expect(d.porServico[0]?.total).toBe(1);
  });

  test("RF15: só reuniões concluídas, do próprio cliente, e uma avaliação por reunião", async () => {
    const concluida = await marcacao(fx, luandaToDate(addDays(todayInLuanda(), -2), "09:00"), "concluida");
    const futura = await marcacao(fx, luandaToDate(addDays(todayInLuanda(), 3), "09:00"), "confirmada");

    expect(
      isBusinessError(await erroDe(submitFeedback(db, { clientId: fx.clientId }, { appointmentId: futura, nota: 5 }))),
    ).toBe(true);
    const outro = await createSchedulingFixture();
    expect(
      isBusinessError(
        await erroDe(submitFeedback(db, { clientId: outro.clientId }, { appointmentId: concluida, nota: 5 })),
      ),
    ).toBe(true);

    await submitFeedback(
      db,
      { clientId: fx.clientId },
      { appointmentId: concluida, nota: 4, comentario: "Muito útil" },
    );
    expect(
      isBusinessError(
        await erroDe(submitFeedback(db, { clientId: fx.clientId }, { appointmentId: concluida, nota: 1 })),
      ),
    ).toBe(true);

    const r = await listFeedback(db);
    expect(r.media).toBe(4);
    expect(r.lista).toHaveLength(1);
    expect(await db.select().from(feedback)).toHaveLength(1);
  });

  test("CT08: relatório mensal exportado em PDF e em Excel", async () => {
    const hoje = todayInLuanda();
    const inicioMes = `${hoje.slice(0, 8)}01`;
    await marcacao(fx, luandaToDate(inicioMes, "10:00"), "concluida");

    const rel = await buildReport(db, "atendimentos", inicioMes, hoje);
    expect(rel.linhas).toHaveLength(1);

    const pdf = await renderReportPdf(rel);
    expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");

    const xlsx = await renderReportExcel(rel);
    expect(xlsx.subarray(0, 2).toString()).toBe("PK"); // ficheiro .xlsx é um ZIP
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(xlsx as unknown as ArrayBuffer);
    const ws = wb.worksheets[0];
    expect(ws?.getImages()).toHaveLength(1); // logótipo
    expect(ws?.getImages()[0]?.range.tl.nativeCol).toBe(0); // no canto superior esquerdo
    expect(ws?.getImages()[0]?.range.tl.nativeRow).toBe(0);
    expect(ws?.getRow(5).getCell(1).value).toBe("Data e hora");
    expect(ws?.rowCount).toBe(6); // logótipo, título, período, linha vazia, cabeçalho, 1 linha

    for (const tipo of ["clientes", "propostas"] as const) {
      const r = await buildReport(db, tipo, inicioMes, hoje);
      expect((await renderReportExcel(r)).length).toBeGreaterThan(1000);
    }
  }, 60000);

  test("relatório recusa intervalos inválidos ou maiores do que 12 meses", async () => {
    expect(isBusinessError(await erroDe(buildReport(db, "propostas", "2026-05-01", "2026-04-01")))).toBe(true);
    expect(isBusinessError(await erroDe(buildReport(db, "propostas", "2024-01-01", "2026-01-01")))).toBe(true);
  });

  test("RF07: lembretes do dia seguinte são idempotentes (mesmo em paralelo)", async () => {
    const agora = new Date("2026-11-02T07:00:00Z"); // 08:00 em Luanda, segunda-feira
    const amanha = "2026-11-03";
    const a = await marcacao(fx, luandaToDate(amanha, "09:00"), "confirmada");
    await marcacao(fx, luandaToDate(amanha, "11:00"), "pendente"); // não confirmada → sem lembrete
    await marcacao(fx, luandaToDate("2026-11-04", "09:00"), "confirmada"); // depois de amanhã → não

    const [r1, r2] = await Promise.all([sendReminders(db, agora), sendReminders(db, agora)]);
    expect(r1.enviados + r2.enviados).toBe(1);
    expect((await sendReminders(db, agora)).enviados).toBe(0);

    const [m] = await db.select().from(appointments).where(eq(appointments.id, a));
    expect(m?.lembreteEnviadoEm).not.toBeNull();
    expect(await db.select().from(notifications)).toHaveLength(2); // cliente + consultor
  });

  test("o endpoint do cron exige o CRON_SECRET", async () => {
    const sem = await cronGET(new Request("http://localhost/api/cron/lembretes"));
    expect(sem.status).toBe(401);
    const errado = await cronGET(
      new Request("http://localhost/api/cron/lembretes", { headers: { authorization: "Bearer errado" } }),
    );
    expect(errado.status).toBe(401);
    const certo = await cronGET(
      new Request("http://localhost/api/cron/lembretes", {
        headers: { authorization: `Bearer ${process.env.CRON_SECRET}` },
      }),
    );
    expect(certo.status).toBe(200);
  });
});
