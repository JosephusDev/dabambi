/**
 * Propostas comerciais (RF09).
 *
 * - O total é calculado SEMPRE no servidor (cêntimos inteiros), nunca aceite do browser.
 * - Os preços e descrições dos itens são copiados para a proposta (o PDF não muda se o serviço mudar).
 * - Estados: rascunho → enviada → aceite | recusada. Só rascunhos se editam/eliminam.
 */
import { and, asc, desc, eq, inArray, ne, type SQL } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { fromCents, proposalTotalCents } from "@/lib/money";
import { todayInLuanda } from "@/lib/time";
import type { Database, DbOrTx } from "@/server/db/client";
import {
  clients,
  consultants,
  proposalItems,
  proposals,
  serviceRequestEvents,
  serviceRequests,
  services,
  user,
} from "@/server/db/schema";
import type { EstadoProposta } from "@/server/db/schema/enums";
import { BusinessError } from "./errors";
import { notify } from "./notifications";
import { nextProposalNumber } from "./proposal-number";

export type ItemInput = { serviceId: string; quantidade: number; precoUnitario: string; desconto: string };
export type PropostaInput = {
  clientId: string;
  requestId?: string;
  validade: string;
  observacoes?: string;
  itens: ItemInput[];
};

/** Quem actua: consultor (só as suas propostas) ou administrador (todas). */
export type StaffCtx = { userId: string; role: "admin" | "consultor"; consultantId?: string };

async function prepararItens(database: DbOrTx, itens: ItemInput[]) {
  const ids = [...new Set(itens.map((i) => i.serviceId))];
  const servicos = await database
    .select({ id: services.id, nome: services.nome })
    .from(services)
    .where(inArray(services.id, ids));
  const nomes = new Map(servicos.map((s) => [s.id, s.nome]));
  return itens.map((i) => {
    const descricao = nomes.get(i.serviceId);
    if (!descricao) throw new BusinessError("Um dos serviços escolhidos já não existe.");
    return { ...i, descricao };
  });
}

async function validarCliente(database: DbOrTx, clientId: string, requestId?: string) {
  const [c] = await database.select({ id: clients.id }).from(clients).where(eq(clients.id, clientId)).limit(1);
  if (!c) throw new BusinessError("Cliente não encontrado.");
  if (requestId) {
    const [p] = await database
      .select({ id: serviceRequests.id })
      .from(serviceRequests)
      .where(and(eq(serviceRequests.id, requestId), eq(serviceRequests.clientId, clientId)))
      .limit(1);
    if (!p) throw new BusinessError("O pedido escolhido não pertence a este cliente.");
  }
}

/** Cria a proposta em rascunho, com número sequencial reservado na mesma transacção. */
export async function createProposal(
  database: Database,
  ctx: StaffCtx & { consultantId: string },
  input: PropostaInput,
) {
  if (input.validade < todayInLuanda()) throw new BusinessError("A validade não pode estar no passado.");
  await validarCliente(database, input.clientId, input.requestId);
  const itens = await prepararItens(database, input.itens);
  const total = fromCents(proposalTotalCents(itens));

  return database.transaction(async (tx) => {
    const numero = await nextProposalNumber(tx);
    const [p] = await tx
      .insert(proposals)
      .values({
        numero,
        clientId: input.clientId,
        consultantId: ctx.consultantId,
        requestId: input.requestId ?? null,
        validade: input.validade,
        observacoes: input.observacoes?.trim() || null,
        total,
      })
      .returning({ id: proposals.id, numero: proposals.numero });
    if (!p) throw new Error("Falha ao criar a proposta.");
    await tx.insert(proposalItems).values(itens.map((i) => ({ ...i, proposalId: p.id })));
    return p;
  });
}

async function carregarParaEquipa(database: DbOrTx, ctx: StaffCtx, id: string) {
  const filtros: SQL[] = [eq(proposals.id, id)];
  if (ctx.role === "consultor") filtros.push(eq(proposals.consultantId, ctx.consultantId ?? ""));
  const [p] = await database
    .select({ p: proposals, clienteUserId: clients.userId })
    .from(proposals)
    .innerJoin(clients, eq(clients.id, proposals.clientId))
    .where(and(...filtros))
    .limit(1);
  if (!p) throw new BusinessError("Proposta não encontrada.");
  return p;
}

/** Substitui itens e dados de um rascunho (recalcula o total). */
export async function updateDraft(database: Database, ctx: StaffCtx, id: string, input: PropostaInput) {
  const { p } = await carregarParaEquipa(database, ctx, id);
  if (p.estado !== "rascunho") throw new BusinessError("Só é possível editar propostas em rascunho.");
  if (p.clientId !== input.clientId) throw new BusinessError("Não é possível mudar o cliente de uma proposta.");
  if (input.validade < todayInLuanda()) throw new BusinessError("A validade não pode estar no passado.");
  await validarCliente(database, input.clientId, input.requestId);
  const itens = await prepararItens(database, input.itens);

  await database.transaction(async (tx) => {
    await tx
      .update(proposals)
      .set({
        requestId: input.requestId ?? null,
        validade: input.validade,
        observacoes: input.observacoes?.trim() || null,
        total: fromCents(proposalTotalCents(itens)),
      })
      .where(eq(proposals.id, id));
    await tx.delete(proposalItems).where(eq(proposalItems.proposalId, id));
    await tx.insert(proposalItems).values(itens.map((i) => ({ ...i, proposalId: id })));
  });
}

export async function deleteDraft(database: DbOrTx, ctx: StaffCtx, id: string) {
  const { p } = await carregarParaEquipa(database, ctx, id);
  if (p.estado !== "rascunho") throw new BusinessError("Só é possível eliminar rascunhos.");
  await database.delete(proposals).where(eq(proposals.id, id));
}

/** Envia ao cliente: notifica-o e, se houver pedido associado, avança-o para "proposta enviada". */
export async function sendProposal(database: Database, ctx: StaffCtx, id: string) {
  const { p, clienteUserId } = await carregarParaEquipa(database, ctx, id);
  if (p.estado !== "rascunho") throw new BusinessError("Esta proposta já foi enviada.");
  if (p.validade < todayInLuanda()) throw new BusinessError("A validade já passou. Actualize-a antes de enviar.");

  await database.transaction(async (tx) => {
    await tx.update(proposals).set({ estado: "enviada", enviadaEm: new Date() }).where(eq(proposals.id, id));
    if (p.requestId)
      await avancarPedido(tx, p.requestId, "proposta_enviada", ctx.userId, `Proposta ${p.numero} enviada.`);
    await notify(tx, {
      userId: clienteUserId,
      tipo: "proposta",
      titulo: `Recebeu a proposta ${p.numero}`,
      link: "/cliente/propostas",
    });
  });
}

async function avancarPedido(
  tx: DbOrTx,
  requestId: string,
  novo: "proposta_enviada" | "em_execucao" | "em_analise",
  autorId: string,
  nota: string,
) {
  const [pedido] = await tx
    .select({ estado: serviceRequests.estado })
    .from(serviceRequests)
    .where(eq(serviceRequests.id, requestId));
  if (!pedido || pedido.estado === novo || pedido.estado === "concluido") return;
  await tx.update(serviceRequests).set({ estado: novo }).where(eq(serviceRequests.id, requestId));
  await tx
    .insert(serviceRequestEvents)
    .values({ requestId, estadoAnterior: pedido.estado, estadoNovo: novo, nota, autorId });
}

/** O cliente aceita ou recusa uma proposta SUA que esteja enviada e dentro da validade. */
export async function respondProposal(
  database: Database,
  ctx: { clientId: string; userId: string },
  id: string,
  resposta: "aceite" | "recusada",
) {
  const [row] = await database
    .select({ p: proposals, consultorUserId: consultants.userId })
    .from(proposals)
    .innerJoin(consultants, eq(consultants.id, proposals.consultantId))
    .where(and(eq(proposals.id, id), eq(proposals.clientId, ctx.clientId)))
    .limit(1);
  if (!row) throw new BusinessError("Proposta não encontrada.");
  const { p } = row;
  if (p.estado !== "enviada") throw new BusinessError("Esta proposta já não aguarda resposta.");
  if (p.validade < todayInLuanda())
    throw new BusinessError("A validade desta proposta terminou. Peça uma actualização.");

  await database.transaction(async (tx) => {
    await tx.update(proposals).set({ estado: resposta, respondidaEm: new Date() }).where(eq(proposals.id, id));
    if (p.requestId) {
      await avancarPedido(
        tx,
        p.requestId,
        resposta === "aceite" ? "em_execucao" : "em_analise",
        ctx.userId,
        `Proposta ${p.numero} ${resposta === "aceite" ? "aceite" : "recusada"} pelo cliente.`,
      );
    }
    await notify(tx, {
      userId: row.consultorUserId,
      tipo: "proposta",
      titulo: `Proposta ${p.numero} ${resposta} pelo cliente`,
      link: `/consultor/propostas/${p.id}`,
    });
  });
}

// ───────────────────────── Consultas ─────────────────────────

const clienteUser = alias(user, "cliente_user");
const consultorUser = alias(user, "consultor_user");

const colunasLista = {
  id: proposals.id,
  numero: proposals.numero,
  estado: proposals.estado,
  total: proposals.total,
  validade: proposals.validade,
  criadoEm: proposals.criadoEm,
  enviadaEm: proposals.enviadaEm,
  cliente: clienteUser.name,
  empresa: clients.nomeEmpresa,
  consultor: consultorUser.name,
};

function baseLista(database: DbOrTx) {
  return database
    .select(colunasLista)
    .from(proposals)
    .innerJoin(clients, eq(clients.id, proposals.clientId))
    .innerJoin(clienteUser, eq(clienteUser.id, clients.userId))
    .innerJoin(consultants, eq(consultants.id, proposals.consultantId))
    .innerJoin(consultorUser, eq(consultorUser.id, consultants.userId));
}

export async function listProposalsForStaff(database: DbOrTx, ctx: StaffCtx, estado?: EstadoProposta) {
  const filtros: SQL[] = [];
  if (ctx.role === "consultor") filtros.push(eq(proposals.consultantId, ctx.consultantId ?? ""));
  if (estado) filtros.push(eq(proposals.estado, estado));
  return baseLista(database)
    .where(filtros.length ? and(...filtros) : undefined)
    .orderBy(desc(proposals.criadoEm))
    .limit(200);
}

/** Propostas do cliente: os rascunhos nunca lhe são mostrados. */
export async function listClientProposals(database: DbOrTx, clientId: string) {
  return baseLista(database)
    .where(and(eq(proposals.clientId, clientId), ne(proposals.estado, "rascunho")))
    .orderBy(desc(proposals.criadoEm));
}

export type ViewerCtx =
  { role: "cliente"; clientId: string } | { role: "consultor"; consultantId: string } | { role: "admin" };

/** Proposta completa (para o detalhe e o PDF), já filtrada pelas permissões de quem pede. */
export async function getProposal(database: DbOrTx, viewer: ViewerCtx, id: string) {
  const filtros: SQL[] = [eq(proposals.id, id)];
  if (viewer.role === "cliente")
    filtros.push(eq(proposals.clientId, viewer.clientId), ne(proposals.estado, "rascunho"));
  if (viewer.role === "consultor") filtros.push(eq(proposals.consultantId, viewer.consultantId));

  const [p] = await database
    .select({
      ...colunasLista,
      clientId: proposals.clientId,
      requestId: proposals.requestId,
      observacoes: proposals.observacoes,
      respondidaEm: proposals.respondidaEm,
      clienteEmail: clienteUser.email,
      clienteTelefone: clienteUser.phone,
      nif: clients.nif,
      endereco: clients.endereco,
      provincia: clients.provincia,
      especialidade: consultants.especialidade,
      consultorEmail: consultorUser.email,
      pedido: serviceRequests.titulo,
    })
    .from(proposals)
    .innerJoin(clients, eq(clients.id, proposals.clientId))
    .innerJoin(clienteUser, eq(clienteUser.id, clients.userId))
    .innerJoin(consultants, eq(consultants.id, proposals.consultantId))
    .innerJoin(consultorUser, eq(consultorUser.id, consultants.userId))
    .leftJoin(serviceRequests, eq(serviceRequests.id, proposals.requestId))
    .where(and(...filtros))
    .limit(1);
  if (!p) return null;

  const itens = await database
    .select({
      id: proposalItems.id,
      serviceId: proposalItems.serviceId,
      descricao: proposalItems.descricao,
      quantidade: proposalItems.quantidade,
      precoUnitario: proposalItems.precoUnitario,
      desconto: proposalItems.desconto,
    })
    .from(proposalItems)
    .where(eq(proposalItems.proposalId, id))
    .orderBy(asc(proposalItems.descricao));
  return { ...p, itens };
}

export type PropostaDetalhe = NonNullable<Awaited<ReturnType<typeof getProposal>>>;
