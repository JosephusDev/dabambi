/**
 * Tradução de erros do PostgreSQL para mensagens amigáveis.
 * Códigos: https://www.postgresql.org/docs/16/errcodes-appendix.html
 */

export const PG_UNIQUE_VIOLATION = "23505";
export const PG_EXCLUSION_VIOLATION = "23P01";
export const PG_FOREIGN_KEY_VIOLATION = "23503";
export const PG_CHECK_VIOLATION = "23514";

type PgErrorLike = { code?: unknown; constraint_name?: unknown; cause?: unknown };

/** Procura o código de erro Postgres (o Drizzle pode embrulhar o erro original em `cause`). */
function findPgError(error: unknown): PgErrorLike | null {
  let current: unknown = error;
  for (let depth = 0; depth < 5 && current; depth++) {
    if (typeof current === "object" && current !== null) {
      const candidate = current as PgErrorLike;
      if (typeof candidate.code === "string" && /^[0-9A-Z]{5}$/.test(candidate.code)) return candidate;
      current = candidate.cause;
    } else {
      return null;
    }
  }
  return null;
}

export function pgErrorCode(error: unknown): string | null {
  const pg = findPgError(error);
  return typeof pg?.code === "string" ? pg.code : null;
}

export function pgConstraintName(error: unknown): string | null {
  const pg = findPgError(error);
  return typeof pg?.constraint_name === "string" ? pg.constraint_name : null;
}

/** Duas marcações do mesmo consultor sobrepostas (EXCLUSION CONSTRAINT). */
export function isOverlapViolation(error: unknown): boolean {
  return pgErrorCode(error) === PG_EXCLUSION_VIOLATION;
}

export function isUniqueViolation(error: unknown, constraint?: string): boolean {
  if (pgErrorCode(error) !== PG_UNIQUE_VIOLATION) return false;
  return constraint ? pgConstraintName(error) === constraint : true;
}

export const MENSAGEM_HORARIO_OCUPADO = "Este horário acabou de ser ocupado. Por favor, escolha outro.";
