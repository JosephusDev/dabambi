/**
 * Regras de validação reutilizáveis (Zod). Mensagens em português de Angola.
 * Estes schemas são partilhados: o formulário valida no browser e o servidor
 * valida OUTRA VEZ com o mesmo schema (nunca se confia no cliente).
 */
import { z } from "zod";

export const emailSchema = z
  .string()
  .trim()
  .min(1, "Indique o endereço de correio electrónico.")
  .max(254, "Endereço demasiado longo.")
  .pipe(z.email("Endereço de correio electrónico inválido."));

/** Telemóvel angolano: 9 dígitos começados por 9, com ou sem +244 e espaços. */
export const ANGOLA_PHONE_REGEX = /^(?:\+?244)?\s?9\d{2}\s?\d{3}\s?\d{3}$/;

export const telefoneSchema = z
  .string()
  .trim()
  .min(1, "Indique o número de telefone.")
  .regex(ANGOLA_PHONE_REGEX, "Número inválido. Exemplo: 923 456 789.");

/** Normaliza para o formato internacional +2449XXXXXXXX (guardado na BD). */
export function normalizePhone(value: string): string {
  const digits = value.replace(/\D/g, "");
  const local = digits.startsWith("244") ? digits.slice(3) : digits;
  return `+244${local}`;
}

/** NIF angolano: empresas têm 10 dígitos; particulares usam o n.º do BI (14 caracteres). */
export const NIF_REGEX = /^[0-9A-Z]{9,14}$/;

export const nifSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(NIF_REGEX, "NIF inválido (9 a 14 letras ou algarismos, sem espaços).");

export const palavraPasseSchema = z
  .string()
  .min(8, "A palavra-passe deve ter pelo menos 8 caracteres.")
  .max(128, "A palavra-passe é demasiado longa.")
  .regex(/[A-Za-z]/, "Inclua pelo menos uma letra.")
  .regex(/\d/, "Inclua pelo menos um algarismo.");

/** Consentimento explícito (Lei n.º 22/11): a checkbox tem de estar marcada. */
export const consentimentoSchema = z
  .boolean()
  .refine((v) => v === true, "Tem de aceitar a Política de Privacidade para continuar.");
