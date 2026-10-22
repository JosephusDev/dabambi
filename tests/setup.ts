/**
 * Preparação do `bun test` (carregado antes de todos os testes, ver bunfig.toml).
 *
 * 1. Aponta a aplicação para a BD de TESTE (nunca para a de desenvolvimento).
 * 2. Aplica as migrations nessa BD.
 * 3. Neutraliza o pacote `server-only` (só faz sentido dentro do Next.js).
 */
import { mock } from "bun:test";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

const testUrl = process.env.DATABASE_URL_TEST;
if (!testUrl) {
  throw new Error("Defina DATABASE_URL_TEST no .env (ver .env.example) e arranque o Docker: bun run services:up");
}

process.env.DATABASE_URL = testUrl;
process.env.DATABASE_URL_UNPOOLED = testUrl;
process.env.EMAIL_PROVIDER = "smtp";

mock.module("server-only", () => ({}));

const client = postgres(testUrl, { prepare: false, max: 1, onnotice: () => {} });
await migrate(drizzle({ client }), { migrationsFolder: "./drizzle" });
await client.end();
