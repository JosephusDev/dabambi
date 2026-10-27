/**
 * RF10/RF14/RF07: mensagens (permissões, lidas/não lidas), pedidos (histórico) e notificações.
 */
import { beforeEach, describe, expect, test } from "bun:test";
import { eq } from "drizzle-orm";
import { clients, consultants, notifications } from "@/server/db/schema";
import { isBusinessError } from "@/server/services/errors";
import {
  getMessages,
  listConversations,
  sendMessage,
  startConversation,
  type MsgCtx,
} from "@/server/services/messages";
import { listNotifications, markNotificationsRead } from "@/server/services/notifications";
import { changeRequestStatus, createRequest, listClientRequests } from "@/server/services/requests";
import { createSchedulingFixture, createUser, db, resetDb } from "../helpers/db";

async function setup() {
  const fx = await createSchedulingFixture();
  const [c] = await db.select({ userId: clients.userId }).from(clients).where(eq(clients.id, fx.clientId));
  const [k] = await db
    .select({ userId: consultants.userId })
    .from(consultants)
    .where(eq(consultants.id, fx.consultantId));
  const adminId = await createUser("admin", "Admin");
  const cliente: MsgCtx = { role: "cliente", userId: c?.userId ?? "", clientId: fx.clientId };
  const consultor: MsgCtx = { role: "consultor", userId: k?.userId ?? "", consultantId: fx.consultantId };
  const admin: MsgCtx = { role: "admin", userId: adminId };
  return { ...fx, cliente, consultor, admin };
}

describe("mensagens", () => {
  let fx: Awaited<ReturnType<typeof setup>>;
  beforeEach(async () => {
    await resetDb();
    fx = await setup();
  });

  test("conversa com o consultor: não lidas e marcação como lidas", async () => {
    const id = await startConversation(db, fx.cliente, {
      assunto: "Dúvida",
      mensagem: "Bom dia",
      consultantId: fx.consultantId,
    });
    let [conv] = await listConversations(db, fx.consultor);
    expect(conv?.naoLidas).toBe(1);
    expect((await listConversations(db, fx.cliente))[0]?.naoLidas).toBe(0);

    await getMessages(db, fx.consultor, id); // abrir = ler
    [conv] = await listConversations(db, fx.consultor);
    expect(conv?.naoLidas).toBe(0);

    await sendMessage(db, fx.consultor, id, "Bom dia, em que posso ajudar?");
    expect((await listConversations(db, fx.cliente))[0]?.naoLidas).toBe(1);
  });

  test("polling: devolve as mensagens a partir da última recebida (sem perder nenhuma)", async () => {
    const id = await startConversation(db, fx.cliente, { assunto: "A", mensagem: "1", consultantId: fx.consultantId });
    const { mensagens } = await getMessages(db, fx.cliente, id);
    const ultima = mensagens.at(-1)?.criadoEm as Date;
    await sendMessage(db, fx.consultor, id, "2");
    const novas = await getMessages(db, fx.cliente, id, ultima);
    // A mensagem-cursor pode vir repetida (mesmo milissegundo); o browser descarta-a pelo id.
    const conteudos = novas.mensagens.map((m) => m.conteudo);
    expect(conteudos).toContain("2");
    expect(conteudos.filter((c) => c === "2")).toHaveLength(1);
    expect(conteudos.length).toBeLessThanOrEqual(2);
  });

  test("conversa para a Administração notifica os admins; outro cliente não lhe acede", async () => {
    const id = await startConversation(db, fx.cliente, {
      assunto: "Recibo",
      mensagem: "Preciso do recibo",
      consultantId: null,
    });
    const avisos = await db.select().from(notifications).where(eq(notifications.userId, fx.admin.userId));
    expect(avisos).toHaveLength(1);
    expect(await listConversations(db, fx.consultor)).toHaveLength(0); // não é dirigida ao consultor
    expect(await listConversations(db, fx.admin)).toHaveLength(1);

    const outro = await createSchedulingFixture();
    const intruso: MsgCtx = { role: "cliente", userId: "x", clientId: outro.clientId };
    const erro = await getMessages(db, intruso, id).then(
      () => null,
      (e: unknown) => e,
    );
    expect(isBusinessError(erro)).toBe(true);
  });
});

describe("pedidos e notificações", () => {
  let fx: Awaited<ReturnType<typeof setup>>;
  beforeEach(async () => {
    await resetDb();
    fx = await setup();
  });

  test("mudar o estado grava histórico, atribui o consultor e notifica o cliente", async () => {
    const p = await createRequest(
      db,
      { userId: fx.cliente.userId },
      { clientId: fx.clientId, titulo: "Legalizar cantina" },
    );
    const staff = { userId: fx.consultor.userId, role: "consultor" as const, consultantId: fx.consultantId };
    await changeRequestStatus(db, staff, p.id, "em_analise", "A recolher documentos");

    const [pedido] = await listClientRequests(db, fx.clientId);
    expect(pedido?.estado).toBe("em_analise");
    expect(pedido?.consultor).not.toBeNull();
    expect(pedido?.eventos.map((e) => e.estadoNovo)).toEqual(["recebido", "em_analise"]);
    expect(pedido?.eventos[1]?.nota).toBe("A recolher documentos");

    const { porLer, lista } = await listNotifications(db, fx.cliente.userId);
    expect(porLer).toBe(1);
    await markNotificationsRead(db, fx.cliente.userId, lista[0]?.id);
    expect((await listNotifications(db, fx.cliente.userId)).porLer).toBe(0);
  });

  test("um consultor não altera pedidos atribuídos a outro consultor", async () => {
    const outro = await createSchedulingFixture();
    const p = await createRequest(
      db,
      { userId: fx.cliente.userId },
      { clientId: fx.clientId, titulo: "X", consultantId: outro.consultantId },
    );
    const staff = { userId: fx.consultor.userId, role: "consultor" as const, consultantId: fx.consultantId };
    const erro = await changeRequestStatus(db, staff, p.id, "concluido").then(
      () => null,
      (e: unknown) => e,
    );
    expect(isBusinessError(erro)).toBe(true);
  });
});
