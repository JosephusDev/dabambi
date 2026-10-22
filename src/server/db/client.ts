/**
 * Cliente Drizzle sobre o driver `postgres` (postgres.js).
 *
 * `prepare: false`: o pooler do Neon (PgBouncer em modo transacção) não suporta
 * prepared statements nomeados; desligá-los faz o MESMO código funcionar no Docker e no Neon.
 */
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { env } from "@/env";
import * as schema from "./schema";

// Em desenvolvimento o hot reload recria módulos; reutilizar a ligação evita esgotar o Postgres.
const globalForDb = globalThis as unknown as { pgClient?: postgres.Sql };

const client =
  globalForDb.pgClient ??
  postgres(env.DATABASE_URL, {
    prepare: false,
    // Em serverless cada instância precisa de poucas ligações; o pooler do Neon multiplexa-as.
    max: env.NODE_ENV === "production" ? 5 : 10,
    idle_timeout: 20,
    // Esconde os avisos NOTICE do Postgres (ex.: "extension already exists") nos logs.
    onnotice: () => {},
  });

if (env.NODE_ENV !== "production") globalForDb.pgClient = client;

export const db = drizzle({ client, schema, casing: "snake_case" });

export type Database = typeof db;
/** Tipo de uma transacção, para serviços que aceitam `db` ou `tx`. */
export type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];
export type DbOrTx = Database | Transaction;
