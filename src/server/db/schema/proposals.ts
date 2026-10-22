/**
 * Propostas comerciais, itens e contador anual da numeração PROP-AAAA-NNNN.
 */
import { sql } from "drizzle-orm";
import { check, date, index, integer, numeric, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { kwanza, timestamps, tz } from "./columns";
import { estadoPropostaEnum } from "./enums";
import { clients, consultants } from "./people";
import { serviceRequests } from "./requests";
import { services } from "./services";

/**
 * Contador por ano para a numeração das propostas.
 * Porquê uma tabela e não uma SEQUENCE: a numeração reinicia em cada ano (PROP-2027-0001)
 * e, dentro da transacção, um `INSERT … ON CONFLICT DO UPDATE … RETURNING` bloqueia a linha
 * do ano — dois pedidos concorrentes nunca obtêm o mesmo número e não ficam buracos.
 */
export const proposalCounters = pgTable("proposal_counters", {
  ano: integer().primaryKey(),
  ultimo: integer().notNull(),
});

export const proposals = pgTable(
  "proposals",
  {
    id: uuid().primaryKey().defaultRandom(),
    /** PROP-AAAA-NNNN */
    numero: text().notNull().unique(),
    clientId: uuid()
      .notNull()
      .references(() => clients.id, { onDelete: "restrict" }),
    consultantId: uuid()
      .notNull()
      .references(() => consultants.id, { onDelete: "restrict" }),
    requestId: uuid().references(() => serviceRequests.id, { onDelete: "set null" }),
    estado: estadoPropostaEnum().notNull().default("rascunho"),
    /** Calculado SEMPRE no servidor a partir dos itens. */
    total: kwanza().notNull().default("0"),
    validade: date({ mode: "string" }).notNull(),
    observacoes: text(),
    enviadaEm: tz(),
    respondidaEm: tz(),
    ...timestamps,
  },
  (t) => [
    index("proposals_client_estado_idx").on(t.clientId, t.estado),
    index("proposals_consultant_idx").on(t.consultantId),
  ],
);

export const proposalItems = pgTable(
  "proposal_items",
  {
    id: uuid().primaryKey().defaultRandom(),
    proposalId: uuid()
      .notNull()
      .references(() => proposals.id, { onDelete: "cascade" }),
    serviceId: uuid()
      .notNull()
      .references(() => services.id, { onDelete: "restrict" }),
    /** Cópia do nome do serviço no momento da proposta (o PDF não muda se o serviço mudar). */
    descricao: text().notNull(),
    quantidade: integer().notNull(),
    precoUnitario: kwanza().notNull(),
    /** Desconto em percentagem (0–100). */
    desconto: numeric({ precision: 5, scale: 2, mode: "string" }).notNull().default("0"),
  },
  (t) => [
    index("proposal_items_proposal_idx").on(t.proposalId),
    check("proposal_items_quantidade_chk", sql`${t.quantidade} > 0`),
    check("proposal_items_desconto_chk", sql`${t.desconto} BETWEEN 0 AND 100`),
  ],
);
