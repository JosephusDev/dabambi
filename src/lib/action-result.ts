/**
 * Resultado padronizado das Server Actions.
 * Porquê: o formulário recebe sempre a mesma forma (sucesso, erro geral ou erros por campo)
 * e pode mostrar toasts e mensagens junto aos campos sem `try/catch` espalhados.
 */
import type { z } from "zod";

export type ActionResult<T = undefined> =
  { ok: true; data: T; message?: string } | { ok: false; error: string; fieldErrors?: Record<string, string[]> };

export function ok<T>(data: T, message?: string): ActionResult<T> {
  return { ok: true, data, message };
}

export function fail(error: string, fieldErrors?: Record<string, string[]>): ActionResult<never> {
  return { ok: false, error, fieldErrors };
}

/** Converte um erro do Zod em `fieldErrors` (primeiro nível de campos). */
export function zodFail(error: z.ZodError): ActionResult<never> {
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.map(String).join(".") || "_";
    (fieldErrors[key] ??= []).push(issue.message);
  }
  return fail("Verifique os campos assinalados.", fieldErrors);
}
