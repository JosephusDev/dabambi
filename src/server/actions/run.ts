/**
 * Execução padronizada das Server Actions: erros de negócio viram mensagens para o utilizador;
 * erros inesperados ficam no log do servidor e o utilizador recebe uma mensagem genérica.
 */
import "server-only";
import { unstable_rethrow } from "next/navigation";
import type { z } from "zod";
import { type ActionResult, fail, ok, zodFail } from "@/lib/action-result";
import { isBusinessError } from "@/server/services/errors";

export async function runAction<S extends z.ZodType, T>(
  schema: S,
  input: unknown,
  fn: (data: z.output<S>) => Promise<T>,
  mensagemSucesso?: string,
): Promise<ActionResult<T>> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return zodFail(parsed.error);
  try {
    return ok(await fn(parsed.data), mensagemSucesso);
  } catch (error) {
    // redirect()/notFound() (ex.: sessão expirada em requireRole) têm de continuar a propagar-se.
    unstable_rethrow(error);
    if (isBusinessError(error)) return fail(error.message);
    console.error("[action] erro inesperado:", error instanceof Error ? error.message : error);
    return fail("Ocorreu um erro inesperado. Tente novamente.");
  }
}
