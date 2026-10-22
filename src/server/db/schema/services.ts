/**
 * Catálogo de serviços da consultoria.
 */
import { sql } from "drizzle-orm";
import { boolean, check, integer, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { kwanza, timestamps } from "./columns";

export const services = pgTable(
  "services",
  {
    id: uuid().primaryKey().defaultRandom(),
    nome: text().notNull(),
    slug: text().notNull().unique(),
    descricao: text().notNull(),
    precoReferencia: kwanza().notNull(),
    duracaoMin: integer().notNull(),
    ativo: boolean().notNull().default(true),
    ...timestamps,
  },
  (t) => [check("services_duracao_chk", sql`${t.duracaoMin} > 0`)],
);
