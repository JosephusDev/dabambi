/**
 * RF09 + CT07: propostas com total calculado no servidor, numeração, estados, permissões e PDF.
 */
import { beforeEach, describe, expect, test } from "bun:test";
import { eq } from "drizzle-orm";
import { addDays, todayInLuanda } from "@/lib/time";
import { clients, notifications, proposals, serviceRequestEvents, serviceRequests } from "@/server/db/schema";
import { renderProposalPdf } from "@/server/pdf/proposal-pdf";
import { isBusinessError } from "@/server/services/errors";
import {
  createProposal,
  deleteDraft,
  getProposal,
  listClientProposals,
  respondProposal,
  sendProposal,
  updateDraft,
} from "@/server/services/proposals";
import { createRequest } from "@/server/services/requests";
import { createSchedulingFixture, createUser, db, resetDb } from "../helpers/db";

const erroDe = (p: Promise<unknown>) =>
  p.then(
    () => null,
    (e: unknown) => e,
  );

async function setup() {
  const fx = await createSchedulingFixture();
  const [cli] = await db.select({ userId: clients.userId }).from(clients).where(eq(clients.id, fx.clientId));
  const consultorUserId = await createUser("consultor", "Outro");
  return {
    ...fx,
    clienteUserId: cli?.userId ?? "",
    staff: { userId: consultorUserId, role: "consultor" as const, consultantId: fx.consultantId },
    entrada: {
      clientId: fx.clientId,
      validade: addDays(todayInLuanda(), 30),
      itens: [
        { serviceId: fx.serviceId, quantidade: 2, precoUnitario: "120000.00", desconto: "10" },
        { serviceId: fx.serviceId, quantidade: 1, precoUnitario: "150000.00", desconto: "0" },
      ],
    },
  };
}

describe("propostas", () => {
  let fx: Awaited<ReturnType<typeof setup>>;
  beforeEach(async () => {
    await resetDb();
    fx = await setup();
  });

  test("cria rascunho com número PROP-AAAA-NNNN e total calculado no servidor", async () => {
    const p = await createProposal(db, fx.staff, fx.entrada);
    expect(p.numero).toMatch(/^PROP-\d{4}-0001$/);
    const [row] = await db.select().from(proposals).where(eq(proposals.id, p.id));
    expect(row?.estado).toBe("rascunho");
    expect(row?.total).toBe("366000.00"); // 2×120 000×0,9 + 150 000
  });

  test("o cliente não vê rascunhos; após envio vê e é notificado", async () => {
    const p = await createProposal(db, fx.staff, fx.entrada);
    expect(await listClientProposals(db, fx.clientId)).toHaveLength(0);
    expect(await getProposal(db, { role: "cliente", clientId: fx.clientId }, p.id)).toBeNull();

    await sendProposal(db, fx.staff, p.id);
    expect(await listClientProposals(db, fx.clientId)).toHaveLength(1);
    const avisos = await db.select().from(notifications).where(eq(notifications.userId, fx.clienteUserId));
    expect(avisos.some((n) => n.tipo === "proposta")).toBe(true);
  });

  test("só rascunhos se editam e eliminam", async () => {
    const p = await createProposal(db, fx.staff, fx.entrada);
    await updateDraft(db, fx.staff, p.id, {
      ...fx.entrada,
      itens: [fx.entrada.itens[1] as (typeof fx.entrada.itens)[number]],
    });
    const [row] = await db.select().from(proposals).where(eq(proposals.id, p.id));
    expect(row?.total).toBe("150000.00");

    await sendProposal(db, fx.staff, p.id);
    expect(isBusinessError(await erroDe(updateDraft(db, fx.staff, p.id, fx.entrada)))).toBe(true);
    expect(isBusinessError(await erroDe(deleteDraft(db, fx.staff, p.id)))).toBe(true);
  });

  test("aceitar avança o pedido associado para 'em execução' (com histórico)", async () => {
    const pedido = await createRequest(
      db,
      { userId: fx.clienteUserId },
      { clientId: fx.clientId, titulo: "Plano de negócio" },
    );
    const p = await createProposal(db, fx.staff, { ...fx.entrada, requestId: pedido.id });
    await sendProposal(db, fx.staff, p.id);
    let [req] = await db.select().from(serviceRequests).where(eq(serviceRequests.id, pedido.id));
    expect(req?.estado).toBe("proposta_enviada");

    await respondProposal(db, { clientId: fx.clientId, userId: fx.clienteUserId }, p.id, "aceite");
    [req] = await db.select().from(serviceRequests).where(eq(serviceRequests.id, pedido.id));
    expect(req?.estado).toBe("em_execucao");
    const eventos = await db.select().from(serviceRequestEvents).where(eq(serviceRequestEvents.requestId, pedido.id));
    expect(eventos.map((e) => e.estadoNovo)).toEqual(["recebido", "proposta_enviada", "em_execucao"]);

    // Não se responde duas vezes.
    const erro = await erroDe(
      respondProposal(db, { clientId: fx.clientId, userId: fx.clienteUserId }, p.id, "recusada"),
    );
    expect(isBusinessError(erro)).toBe(true);
  });

  test("um cliente não responde a propostas de outro cliente; outro consultor não as envia", async () => {
    const p = await createProposal(db, fx.staff, fx.entrada);
    const outro = await createSchedulingFixture();
    const intruso = { userId: "x", role: "consultor" as const, consultantId: outro.consultantId };
    expect(isBusinessError(await erroDe(sendProposal(db, intruso, p.id)))).toBe(true);

    await sendProposal(db, fx.staff, p.id);
    const erro = await erroDe(respondProposal(db, { clientId: outro.clientId, userId: "y" }, p.id, "aceite"));
    expect(isBusinessError(erro)).toBe(true);
  });

  test("rejeita validade no passado", async () => {
    const erro = await erroDe(createProposal(db, fx.staff, { ...fx.entrada, validade: addDays(todayInLuanda(), -1) }));
    expect(isBusinessError(erro)).toBe(true);
  });

  test("CT07: gera o PDF da proposta", async () => {
    const p = await createProposal(db, fx.staff, { ...fx.entrada, observacoes: "Inclui deslocação ao Negage." });
    const detalhe = await getProposal(db, { role: "admin" }, p.id);
    expect(detalhe).not.toBeNull();
    const pdf = await renderProposalPdf(detalhe as NonNullable<typeof detalhe>);
    expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
    expect(pdf.length).toBeGreaterThan(2000);
  }, 30000);
});
