/**
 * Colunas reutilizáveis.
 */
import { numeric, timestamp } from "drizzle-orm/pg-core";

/**
 * Data/hora SEMPRE com fuso (timestamptz).
 * Porquê: a Vercel corre em UTC; guardar o instante absoluto evita ambiguidades e a
 * conversão para Africa/Luanda é feita apenas na apresentação (src/lib/format.ts).
 */
export const tz = () => timestamp({ withTimezone: true, mode: "date" });

/** Datas de criação e actualização automáticas. */
export const timestamps = {
  criadoEm: tz().notNull().defaultNow(),
  atualizadoEm: tz()
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

/**
 * Valor monetário em Kwanza: numeric(14,2) lido como string.
 * Porquê: `number` (vírgula flutuante) perde precisão em dinheiro; os cálculos
 * são feitos em cêntimos inteiros em src/lib/money.ts.
 */
export const kwanza = () => numeric({ precision: 14, scale: 2, mode: "string" });
