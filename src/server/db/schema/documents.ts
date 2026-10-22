/**
 * Metadados dos documentos. O ficheiro em si está no bucket S3 (MinIO/R2), em `objectKey`.
 * O registo só é criado depois de o upload ser confirmado no bucket.
 */
import { sql } from "drizzle-orm";
import { check, index, integer, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { user } from "./auth";
import { timestamps } from "./columns";
import { clients } from "./people";
import { serviceRequests } from "./requests";

/** Limite de 10 MB, repetido na BD como última linha de defesa. */
export const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024;

export const documents = pgTable(
  "documents",
  {
    id: uuid().primaryKey().defaultRandom(),
    clientId: uuid()
      .notNull()
      .references(() => clients.id, { onDelete: "cascade" }),
    requestId: uuid().references(() => serviceRequests.id, { onDelete: "set null" }),
    uploadedBy: text()
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    nomeOriginal: text().notNull(),
    objectKey: text().notNull().unique(),
    mime: text().notNull(),
    tamanho: integer().notNull(),
    ...timestamps,
  },
  (t) => [
    index("documents_client_idx").on(t.clientId, t.criadoEm),
    check("documents_tamanho_chk", sql`${t.tamanho} > 0 AND ${t.tamanho} <= ${sql.raw(String(MAX_DOCUMENT_BYTES))}`),
  ],
);
