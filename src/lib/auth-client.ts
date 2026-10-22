/**
 * Cliente do Better Auth para Client Components (login, registo, terminar sessão…).
 */
import { adminClient, inferAdditionalFields } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";
import { ac, roles } from "@/lib/permissions";

export const authClient = createAuthClient({
  plugins: [
    adminClient({ ac, roles }),
    inferAdditionalFields({ user: { phone: { type: "string", required: false } } }),
  ],
});

/** Mensagens em português para os códigos de erro mais comuns do Better Auth. */
const ERROS: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "E-mail ou palavra-passe incorrectos.",
  EMAIL_NOT_VERIFIED: "Confirme primeiro o seu e-mail. Enviámos-lhe um novo link de confirmação.",
  USER_ALREADY_EXISTS: "Já existe uma conta com este e-mail.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "Já existe uma conta com este e-mail.",
  PASSWORD_TOO_SHORT: "A palavra-passe é demasiado curta.",
  PASSWORD_TOO_LONG: "A palavra-passe é demasiado longa.",
  INVALID_TOKEN: "O link é inválido ou expirou. Peça um novo.",
  BANNED_USER: "A sua conta está desactivada. Contacte a Dabambi Consultoria.",
};

/** Traduz um erro devolvido pelo authClient para uma mensagem amigável. */
export function authErrorMessage(error: { code?: string; message?: string; status?: number } | null): string {
  if (!error) return "Ocorreu um erro inesperado.";
  if (error.status === 429) return "Demasiadas tentativas. Aguarde alguns minutos e tente novamente.";
  if (error.code && ERROS[error.code]) return ERROS[error.code] as string;
  // Mensagens dos nossos hooks (já em português) passam directamente.
  if (error.status === 400 && error.message) return error.message;
  if (error.status === 403 && error.message?.toLowerCase().includes("banned")) return ERROS.BANNED_USER as string;
  return "Não foi possível concluir o pedido. Tente novamente.";
}
