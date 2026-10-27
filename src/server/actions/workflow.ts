"use server";

/**
 * Server Actions de pedidos, propostas, mensagens e notificações (Iteração 3).
 * Ordem em cada acção: 1) sessão e perfil  2) validação Zod  3) serviço de negócio.
 */
import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  mensagemSchema,
  mudarEstadoPedidoSchema,
  novaConversaSchema,
  novoPedidoSchema,
  pedidoEquipaSchema,
  propostaSchema,
  respostaPropostaSchema,
} from "@/lib/validations/workflow";
import { requireClient, requireMessagingCtx, requireStaff, requireUser } from "@/server/auth/session";
import { db } from "@/server/db/client";
import { listClients } from "@/server/services/clients";
import { BusinessError } from "@/server/services/errors";
import { getMessages, listConversations, sendMessage, startConversation } from "@/server/services/messages";
import { listNotifications, markNotificationsRead } from "@/server/services/notifications";
import { createProposal, deleteDraft, respondProposal, sendProposal, updateDraft } from "@/server/services/proposals";
import { changeRequestStatus, createRequest, listOpenRequestsOfClient } from "@/server/services/requests";
import { runAction } from "./run";

// ───────────────────────── Pedidos (RF14) ─────────────────────────

export async function createMyRequestAction(input: unknown) {
  const ctx = await requireClient();
  return runAction(
    novoPedidoSchema,
    input,
    async (d) => {
      await createRequest(db, ctx, {
        clientId: ctx.clientId,
        titulo: d.titulo,
        descricao: d.descricao,
        serviceId: d.serviceId || undefined,
      });
      revalidatePath("/cliente/pedidos");
      revalidatePath("/cliente");
    },
    "Pedido registado. Vamos analisá-lo em breve.",
  );
}

export async function createRequestForClientAction(input: unknown) {
  const ctx = await requireStaff();
  return runAction(
    pedidoEquipaSchema,
    input,
    async (d) => {
      await createRequest(db, ctx, {
        clientId: d.clientId,
        titulo: d.titulo,
        descricao: d.descricao,
        serviceId: d.serviceId || undefined,
        consultantId: ctx.consultantId,
      });
      revalidatePath(`/${ctx.role}/pedidos`);
    },
    "Pedido criado.",
  );
}

export async function changeRequestStatusAction(input: unknown) {
  const ctx = await requireStaff();
  return runAction(
    mudarEstadoPedidoSchema,
    input,
    async ({ requestId, estado, nota }) => {
      await changeRequestStatus(db, ctx, requestId, estado, nota);
      revalidatePath(`/${ctx.role}/pedidos`);
    },
    "Estado do pedido actualizado.",
  );
}

// ───────────────────────── Propostas (RF09) ─────────────────────────

const pesquisaSchema = z.object({ q: z.string().trim().max(80) });

/** Pesquisa de clientes para o seleccionador da proposta (no servidor, 10 resultados). */
export async function searchClientsAction(input: unknown) {
  await requireStaff();
  return runAction(pesquisaSchema, input, async ({ q }) => {
    const { rows } = await listClients(db, { q, page: 1 });
    return rows
      .slice(0, 10)
      .map((c) => ({ id: c.id, nome: c.nomeEmpresa ?? c.nome, detalhe: c.nomeEmpresa ? c.nome : c.email }));
  });
}

export async function openRequestsOfClientAction(input: unknown) {
  await requireStaff();
  return runAction(z.object({ clientId: z.uuid() }), input, ({ clientId }) => listOpenRequestsOfClient(db, clientId));
}

function consultorObrigatorio(ctx: Awaited<ReturnType<typeof requireStaff>>) {
  if (!ctx.consultantId) throw new BusinessError("Só os consultores podem criar propostas.");
  return { ...ctx, consultantId: ctx.consultantId };
}

const guardarPropostaSchema = z.object({ dados: propostaSchema, enviar: z.boolean() });

export async function createProposalAction(input: unknown) {
  const ctx = await requireStaff();
  return runAction(guardarPropostaSchema, input, async ({ dados, enviar }) => {
    const staff = consultorObrigatorio(ctx);
    const p = await createProposal(db, staff, { ...dados, requestId: dados.requestId || undefined });
    if (enviar) await sendProposal(db, staff, p.id);
    revalidatePath("/consultor/propostas");
    return p;
  });
}

const editarPropostaSchema = z.object({ id: z.uuid(), dados: propostaSchema, enviar: z.boolean() });

export async function updateProposalAction(input: unknown) {
  const ctx = await requireStaff();
  return runAction(editarPropostaSchema, input, async ({ id, dados, enviar }) => {
    await updateDraft(db, ctx, id, { ...dados, requestId: dados.requestId || undefined });
    if (enviar) await sendProposal(db, ctx, id);
    revalidatePath("/consultor/propostas");
    revalidatePath(`/consultor/propostas/${id}`);
    return { id };
  });
}

export async function sendProposalAction(input: unknown) {
  const ctx = await requireStaff();
  return runAction(
    z.object({ id: z.uuid() }),
    input,
    async ({ id }) => {
      await sendProposal(db, ctx, id);
      revalidatePath(`/${ctx.role}/propostas`);
      revalidatePath(`/consultor/propostas/${id}`);
    },
    "Proposta enviada ao cliente.",
  );
}

export async function deleteDraftAction(input: unknown) {
  const ctx = await requireStaff();
  return runAction(
    z.object({ id: z.uuid() }),
    input,
    async ({ id }) => {
      await deleteDraft(db, ctx, id);
      revalidatePath("/consultor/propostas");
    },
    "Rascunho eliminado.",
  );
}

/** O cliente aceita ou recusa — o clientId vem da sessão. */
export async function respondProposalAction(input: unknown) {
  const ctx = await requireClient();
  return runAction(respostaPropostaSchema, input, async ({ id, resposta }) => {
    await respondProposal(db, ctx, id, resposta);
    revalidatePath("/cliente/propostas");
    revalidatePath("/cliente/pedidos");
    return { resposta };
  });
}

// ───────────────────────── Mensagens (RF10) ─────────────────────────

export async function listConversationsAction() {
  const ctx = await requireMessagingCtx();
  return runAction(z.undefined(), undefined, async () => {
    const lista = await listConversations(db, ctx);
    return lista.map((c) => ({ ...c, ultimaMensagemEm: c.ultimaMensagemEm.toISOString() }));
  });
}

const lerSchema = z.object({ conversationId: z.uuid(), depoisDe: z.iso.datetime({ offset: true }).optional() });

export async function getMessagesAction(input: unknown) {
  const ctx = await requireMessagingCtx();
  return runAction(lerSchema, input, async ({ conversationId, depoisDe }) => {
    const r = await getMessages(db, ctx, conversationId, depoisDe ? new Date(depoisDe) : undefined);
    return {
      assunto: r.assunto,
      euId: ctx.userId,
      mensagens: r.mensagens.map((m) => ({
        ...m,
        criadoEm: m.criadoEm.toISOString(),
        lidaEm: m.lidaEm?.toISOString() ?? null,
      })),
    };
  });
}

export async function sendMessageAction(input: unknown) {
  const ctx = await requireMessagingCtx();
  return runAction(mensagemSchema, input, async ({ conversationId, conteudo }) => {
    const m = await sendMessage(db, ctx, conversationId, conteudo);
    return { id: m?.id ?? null };
  });
}

export async function startConversationAction(input: unknown) {
  const ctx = await requireMessagingCtx();
  return runAction(novaConversaSchema, input, async (d) => {
    const id = await startConversation(db, ctx, {
      assunto: d.assunto,
      mensagem: d.mensagem,
      consultantId: d.consultantId || null,
      clientId: d.clientId,
    });
    return { id };
  });
}

// ───────────────────────── Notificações (RF07) ─────────────────────────

export async function getNotificationsAction() {
  const ctx = await requireUser();
  return runAction(z.undefined(), undefined, async () => {
    const r = await listNotifications(db, ctx.userId);
    return { porLer: r.porLer, lista: r.lista.map((n) => ({ ...n, criadoEm: n.criadoEm.toISOString() })) };
  });
}

export async function markNotificationsReadAction(input: unknown) {
  const ctx = await requireUser();
  return runAction(z.object({ id: z.uuid().optional() }), input, async ({ id }) => {
    await markNotificationsRead(db, ctx.userId, id);
  });
}
