import { defineConfig } from "drizzle-kit";

// As migrations usam a ligação directa (sem pooler) quando existe, como recomenda o Neon.
const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL não definida.");

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/server/db/schema/index.ts",
  out: "./drizzle",
  // camelCase no TypeScript ↔ snake_case no SQL (tem de coincidir com o cliente em db/client.ts).
  casing: "snake_case",
  dbCredentials: { url },
  strict: true,
  verbose: true,
});
