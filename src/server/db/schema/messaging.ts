/**
 * Conversas, mensagens, notificações internas e pedidos de contacto.
 */
import { boolean, index, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { user } from "./auth";
import { timestamps, tz } from "./columns";
import { estadoContactoEnum, tipoNotificacaoEnum } from "./enums";
import { clients, consultants } from "./people";

/**
 * Conversa de um cliente sobre um assunto.
 * `consultantId` nulo = dirigida à administração (todos os admins a vêem).
 */
export const conversations = pgTable(
  "conversations",
  {
    id: uuid().primaryKey().defaultRandom(),
    clientId: uuid()
      .notNull()
      .references(() => clients.id, { onDelete: "cascade" }),
    consultantId: uuid().references(() => consultants.id, { onDelete: "set null" }),
    assunto: text().notNull(),
    ultimaMensagemEm: tz().notNull().defaultNow(),
    ...timestamps,
  },
  (t) => [
    index("conversations_client_idx").on(t.clientId, t.ultimaMensagemEm),
    index("conversations_consultant_idx").on(t.consultantId, t.ultimaMensagemEm),
  ],
);

export const messages = pgTable(
  "messages",
  {
    id: uuid().primaryKey().defaultRandom(),
    conversationId: uuid()
      .notNull()
      .references(() => conversations.id, { onDelete: "cascade" }),
    // Contas não se eliminam (desactivam-se), por isso o histórico fica protegido.
    senderId: text()
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    conteudo: text().notNull(),
    /** Quando foi lida pelo outro lado da conversa (nulo = não lida). */
    lidaEm: tz(),
    criadoEm: tz().notNull().defaultNow(),
  },
  (t) => [index("messages_conversation_idx").on(t.conversationId, t.criadoEm)],
);

export const notifications = pgTable(
  "notifications",
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: text()
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    tipo: tipoNotificacaoEnum().notNull(),
    titulo: text().notNull(),
    link: text(),
    lida: boolean().notNull().default(false),
    criadoEm: tz().notNull().defaultNow(),
  },
  (t) => [index("notifications_user_lida_idx").on(t.userId, t.lida, t.criadoEm)],
);

/** Pedidos enviados pelo formulário público de contacto. */
export const contactRequests = pgTable(
  "contact_requests",
  {
    id: uuid().primaryKey().defaultRandom(),
    nome: text().notNull(),
    email: text().notNull(),
    telefone: text(),
    mensagem: text().notNull(),
    estado: estadoContactoEnum().notNull().default("novo"),
    ...timestamps,
  },
  (t) => [index("contact_requests_estado_idx").on(t.estado, t.criadoEm)],
);
