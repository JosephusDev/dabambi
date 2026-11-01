/**
 * Conteúdo editável do site (gestão pelo administrador).
 *
 * - `site_settings`: textos e escolhas do site num documento JSON validado com Zod
 *   (src/lib/validations/site-content.ts). Um JSON flexível evita uma migration por cada
 *   campo novo, e o Zod garante a estrutura.
 * - `media`: imagens (banners, fundos, fotos da equipa) guardadas na própria BD em WebP.
 *   Porquê na BD: no MVP a aplicação depende só do PostgreSQL; as imagens são reduzidas
 *   no envio (máx. 1920 px) e servidas com cache longa, por isso o peso é pequeno.
 */
import { customType, integer, jsonb, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { tz } from "./columns";

/** Tipo `bytea` do PostgreSQL ↔ Buffer do Node. */
const bytea = customType<{ data: Buffer; driverData: Buffer }>({
  dataType: () => "bytea",
});

export const siteSettings = pgTable("site_settings", {
  chave: text().primaryKey(),
  valor: jsonb().notNull(),
  atualizadoEm: tz()
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export const media = pgTable("media", {
  id: uuid().primaryKey().defaultRandom(),
  nome: text().notNull(),
  mime: text().notNull(),
  dados: bytea().notNull(),
  largura: integer().notNull(),
  altura: integer().notNull(),
  tamanho: integer().notNull(),
  criadoEm: tz().notNull().defaultNow(),
});
