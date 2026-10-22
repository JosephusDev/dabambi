/**
 * Schemas dos formulários de autenticação.
 */
import { z } from "zod";
import { consentimentoSchema, emailSchema, nifSchema, palavraPasseSchema, telefoneSchema } from "./common";

export const entrarSchema = z.object({
  email: emailSchema,
  palavraPasse: z.string().min(1, "Indique a palavra-passe."),
});
export type EntrarInput = z.infer<typeof entrarSchema>;

/**
 * Dados do registo de cliente.
 * Validado no browser (react-hook-form) e de novo no servidor, no hook do Better Auth
 * (src/server/auth/auth.ts), antes de a conta ser criada.
 */
export const registoClienteSchema = z
  .object({
    tipo: z.enum(["particular", "empresa"]),
    nome: z.string().trim().min(3, "Indique o nome completo.").max(120, "Nome demasiado longo."),
    nomeEmpresa: z.string().trim().max(160, "Nome demasiado longo.").optional(),
    nif: z.union([nifSchema, z.literal("")]).optional(),
    email: emailSchema,
    telefone: telefoneSchema,
    palavraPasse: palavraPasseSchema,
    consentimento: consentimentoSchema,
  })
  .superRefine((data, ctx) => {
    if (data.tipo === "empresa") {
      if (!data.nomeEmpresa || data.nomeEmpresa.length < 2) {
        ctx.addIssue({ code: "custom", path: ["nomeEmpresa"], message: "Indique o nome da empresa." });
      }
      if (!data.nif) {
        ctx.addIssue({ code: "custom", path: ["nif"], message: "O NIF é obrigatório para empresas." });
      }
    }
  });
export type RegistoClienteInput = z.infer<typeof registoClienteSchema>;

/** Versão do formulário: acrescenta a confirmação da palavra-passe (só existe no browser). */
export const registoClienteFormSchema = z
  .object({
    tipo: z.enum(["particular", "empresa"]),
    nome: z.string(),
    nomeEmpresa: z.string().optional(),
    nif: z.string().optional(),
    email: z.string(),
    telefone: z.string(),
    palavraPasse: z.string(),
    confirmarPalavraPasse: z.string(),
    consentimento: z.boolean(),
  })
  .superRefine((data, ctx) => {
    const { confirmarPalavraPasse, ...rest } = data;
    const parsed = registoClienteSchema.safeParse(rest);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        ctx.addIssue({ code: "custom", path: issue.path, message: issue.message });
      }
    }
    if (confirmarPalavraPasse !== data.palavraPasse) {
      ctx.addIssue({ code: "custom", path: ["confirmarPalavraPasse"], message: "As palavras-passe não coincidem." });
    }
  });
export type RegistoClienteFormInput = z.infer<typeof registoClienteFormSchema>;

export const recuperarSchema = z.object({ email: emailSchema });
export type RecuperarInput = z.infer<typeof recuperarSchema>;

export const redefinirSchema = z
  .object({
    palavraPasse: palavraPasseSchema,
    confirmarPalavraPasse: z.string(),
  })
  .refine((d) => d.palavraPasse === d.confirmarPalavraPasse, {
    path: ["confirmarPalavraPasse"],
    message: "As palavras-passe não coincidem.",
  });
export type RedefinirInput = z.infer<typeof redefinirSchema>;
