/**
 * Erro de regra de negócio, com mensagem segura para mostrar ao utilizador.
 * As Server Actions convertem-no em `fail(mensagem)`; outros erros ficam genéricos
 * (não se expõem detalhes técnicos — OWASP A05).
 */
export class BusinessError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BusinessError";
  }
}

export function isBusinessError(error: unknown): error is BusinessError {
  return error instanceof BusinessError;
}
