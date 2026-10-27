/**
 * Mensagens entre cliente e consultor/administração (RF10).
 *
 * Quem vê cada conversa:
 *  - cliente: as suas;
 *  - consultor: as dirigidas a si;
 *  - administrador: todas (as dirigidas à "Administração" e as restantes, para supervisão).
 * "Não lida" = mensagem do OUTRO lado com `lidaEm` nulo.
 */
import { and, asc, desc, eq, isNull, ne, sql, type SQL } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import type { DbOrTx } from "@/server/db/client";
import { clients, consultants, conversations, messages, user } from "@/server/db/schema";
import { BusinessError } from "./errors";
import { notify } from "./notifications";

export type MsgCtx =
  | { role: "cliente"; userId: string; clientId: string }
  | { role: "consultor"; userId: string; consultantId: string }
  | { role: "admin"; userId: string };

const clienteUser = alias(user, "cliente_user");
const consultorUser = alias(user, "consultor_user");
const remetente = alias(user, "remetente");

function scope(ctx: MsgCtx): SQL | undefined {
  if (ctx.role === "cliente") return eq(conversations.clientId, ctx.clientId);
  if (ctx.role === "consultor") return eq(conversations.consultantId, ctx.consultantId);
  return undefined;
}

/** Mensagens que o utilizador ainda não leu numa conversa (enviadas pelo outro lado). */
function naoLidasPara(ctx: MsgCtx): SQL {
  const doCliente = sql`${messages.senderId} = ${clients.userId}`;
  return ctx.role === "cliente"
    ? sql`${messages.lidaEm} is null and not (${doCliente})`
    : sql`${messages.lidaEm} is null and ${doCliente}`;
}

export async function listConversations(database: DbOrTx, ctx: MsgCtx) {
  const naoLidas = sql<number>`(
    select count(*) from ${messages}
    where ${messages.conversationId} = ${conversations.id} and ${naoLidasPara(ctx)}
  )`.mapWith(Number);
  const ultima = sql<string | null>`(
    select ${messages.conteudo} from ${messages}
    where ${messages.conversationId} = ${conversations.id}
    order by ${messages.criadoEm} desc limit 1
  )`;

  return database
    .select({
      id: conversations.id,
      assunto: conversations.assunto,
      ultimaMensagemEm: conversations.ultimaMensagemEm,
      cliente: clienteUser.name,
      empresa: clients.nomeEmpresa,
      consultor: consultorUser.name,
      naoLidas,
      ultima,
    })
    .from(conversations)
    .innerJoin(clients, eq(clients.id, conversations.clientId))
    .innerJoin(clienteUser, eq(clienteUser.id, clients.userId))
    .leftJoin(consultants, eq(consultants.id, conversations.consultantId))
    .leftJoin(consultorUser, eq(consultorUser.id, consultants.userId))
    .where(scope(ctx))
    .orderBy(desc(conversations.ultimaMensagemEm))
    .limit(100);
}

async function assertAcesso(database: DbOrTx, ctx: MsgCtx, conversationId: string) {
  const filtros: SQL[] = [eq(conversations.id, conversationId)];
  const s = scope(ctx);
  if (s) filtros.push(s);
  const [c] = await database
    .select({
      id: conversations.id,
      clienteUserId: clients.userId,
      consultorUserId: consultants.userId,
      assunto: conversations.assunto,
    })
    .from(conversations)
    .innerJoin(clients, eq(clients.id, conversations.clientId))
    .leftJoin(consultants, eq(consultants.id, conversations.consultantId))
    .where(and(...filtros))
    .limit(1);
  if (!c) throw new BusinessError("Conversa não encontrada.");
  return c;
}

/**
 * Mensagens da conversa (todas, ou só as posteriores a `depoisDe` — usado no polling)
 * e marca como lidas as que o utilizador recebeu.
 */
export async function getMessages(database: DbOrTx, ctx: MsgCtx, conversationId: string, depoisDe?: Date) {
  const conversa = await assertAcesso(database, ctx, conversationId);

  // Marca como lidas as mensagens do outro lado.
  const doCliente = eq(messages.senderId, conversa.clienteUserId);
  await database
    .update(messages)
    .set({ lidaEm: new Date() })
    .where(
      and(
        eq(messages.conversationId, conversationId),
        isNull(messages.lidaEm),
        ctx.role === "cliente" ? ne(messages.senderId, conversa.clienteUserId) : doCliente,
      ),
    );

  const filtros: SQL[] = [eq(messages.conversationId, conversationId)];
  // O PostgreSQL guarda microssegundos e o JS só milissegundos: compara-se truncado e com >=
  // (nunca se perde uma mensagem do mesmo milissegundo; o browser descarta repetidas pelo id).
  if (depoisDe)
    filtros.push(sql`date_trunc('milliseconds', ${messages.criadoEm}) >= ${depoisDe.toISOString()}::timestamptz`);
  const lista = await database
    .select({
      id: messages.id,
      conteudo: messages.conteudo,
      criadoEm: messages.criadoEm,
      lidaEm: messages.lidaEm,
      senderId: messages.senderId,
      remetente: remetente.name,
      remetentePerfil: remetente.role,
    })
    .from(messages)
    .innerJoin(remetente, eq(remetente.id, messages.senderId))
    .where(and(...filtros))
    .orderBy(asc(messages.criadoEm))
    .limit(500);
  return { assunto: conversa.assunto, mensagens: lista };
}

export async function sendMessage(database: DbOrTx, ctx: MsgCtx, conversationId: string, conteudo: string) {
  const conversa = await assertAcesso(database, ctx, conversationId);
  const texto = conteudo.trim();
  if (!texto) throw new BusinessError("Escreva uma mensagem.");

  const [m] = await database
    .insert(messages)
    .values({ conversationId, senderId: ctx.userId, conteudo: texto })
    .returning({ id: messages.id, criadoEm: messages.criadoEm });
  await database
    .update(conversations)
    .set({ ultimaMensagemEm: new Date() })
    .where(eq(conversations.id, conversationId));

  // Avisa o outro lado: o cliente, o consultor da conversa ou (sem consultor) os administradores.
  const destinatarios: string[] = [];
  if (ctx.role !== "cliente") destinatarios.push(conversa.clienteUserId);
  else if (conversa.consultorUserId) destinatarios.push(conversa.consultorUserId);
  else {
    const admins = await database.select({ id: user.id }).from(user).where(eq(user.role, "admin"));
    destinatarios.push(...admins.map((a) => a.id));
  }
  await notify(
    database,
    ...destinatarios
      .filter((id) => id !== ctx.userId)
      .map((userId) => ({
        userId,
        tipo: "mensagem" as const,
        titulo: `Nova mensagem: ${conversa.assunto}`,
        link:
          userId === conversa.clienteUserId
            ? `/cliente/mensagens?c=${conversationId}`
            : userId === conversa.consultorUserId
              ? `/consultor/mensagens?c=${conversationId}`
              : `/admin/mensagens?c=${conversationId}`,
      })),
  );
  return m;
}

/** Nova conversa: o cliente escolhe o destino (consultor ou administração); a equipa escolhe o cliente. */
export async function startConversation(
  database: DbOrTx,
  ctx: MsgCtx,
  input: { assunto: string; mensagem: string; consultantId?: string | null; clientId?: string },
) {
  let clientId: string;
  let consultantId: string | null;
  if (ctx.role === "cliente") {
    clientId = ctx.clientId;
    consultantId = input.consultantId ?? null;
  } else {
    if (!input.clientId) throw new BusinessError("Escolha o cliente.");
    clientId = input.clientId;
    consultantId = ctx.role === "consultor" ? ctx.consultantId : null;
  }
  const [c] = await database
    .insert(conversations)
    .values({ clientId, consultantId, assunto: input.assunto.trim() })
    .returning({ id: conversations.id });
  if (!c) throw new Error("Falha ao criar a conversa.");
  await sendMessage(database, ctx, c.id, input.mensagem);
  return c.id;
}

/** Total de mensagens por ler (para o menu). */
export async function unreadMessagesCount(database: DbOrTx, ctx: MsgCtx) {
  const lista = await listConversations(database, ctx);
  return lista.reduce((n, c) => n + c.naoLidas, 0);
}
