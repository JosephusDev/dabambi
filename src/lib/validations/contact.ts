/**
 * Schema do formulário público de contacto (RF01).
 */
import { z } from "zod";
import { ANGOLA_PHONE_REGEX, consentimentoSchema, emailSchema } from "./common";

export const contactoSchema = z.object({
  nome: z.string().trim().min(3, "Indique o seu nome.").max(120, "Nome demasiado longo."),
  email: emailSchema,
  telefone: z
    .string()
    .trim()
    .max(20)
    .refine((v) => v === "" || ANGOLA_PHONE_REGEX.test(v), "Número inválido. Exemplo: 923 456 789.")
    .optional(),
  mensagem: z
    .string()
    .trim()
    .min(10, "Escreva uma mensagem com pelo menos 10 caracteres.")
    .max(2000, "A mensagem não pode ter mais de 2000 caracteres."),
  consentimento: consentimentoSchema,
  /** Campo-armadilha invisível: as pessoas deixam-no vazio, os robôs de spam preenchem-no. */
  website: z.string().max(0).optional(),
});

export type ContactoInput = z.infer<typeof contactoSchema>;
