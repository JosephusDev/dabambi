/**
 * Schemas de gestão: clientes, utilizadores, serviços e perfil.
 */
import { z } from "zod";
import { emailSchema, nifSchema, palavraPasseSchema, telefoneSchema } from "./common";

const opcional = (s: z.ZodString) => z.union([s, z.literal("")]).optional();

/** Dados da ficha do cliente (editáveis pelo admin e, em parte, pelo próprio cliente). */
export const fichaClienteSchema = z
  .object({
    nome: z.string().trim().min(3, "Indique o nome completo.").max(120),
    telefone: telefoneSchema,
    tipo: z.enum(["particular", "empresa"]),
    nomeEmpresa: opcional(z.string().trim().max(160)),
    nif: z.union([nifSchema, z.literal("")]).optional(),
    endereco: opcional(z.string().trim().max(240)),
    provincia: opcional(z.string().trim().max(60)),
  })
  .superRefine((d, ctx) => {
    if (d.tipo === "empresa" && !d.nomeEmpresa) {
      ctx.addIssue({ code: "custom", path: ["nomeEmpresa"], message: "Indique o nome da empresa." });
    }
  });
export type FichaClienteInput = z.infer<typeof fichaClienteSchema>;

/** Novo cliente criado pela administração (ex.: atendimento presencial). */
export const novoClienteSchema = z.intersection(
  fichaClienteSchema,
  z.object({
    email: emailSchema,
    palavraPasse: palavraPasseSchema,
    consentimento: z.boolean().refine((v) => v, "Confirme que o cliente deu consentimento ao tratamento dos dados."),
  }),
);
export type NovoClienteInput = z.infer<typeof novoClienteSchema>;

export const PERFIS = ["admin", "consultor", "cliente"] as const;

/** Nova conta de equipa (admin ou consultor). Clientes usam `novoClienteSchema`. */
export const novoUtilizadorSchema = z
  .object({
    nome: z.string().trim().min(3, "Indique o nome completo.").max(120),
    email: emailSchema,
    telefone: z.union([telefoneSchema, z.literal("")]).optional(),
    perfil: z.enum(["admin", "consultor"]),
    especialidade: z.string().trim().max(120).optional(),
    palavraPasse: palavraPasseSchema,
  })
  .superRefine((d, ctx) => {
    if (d.perfil === "consultor" && !d.especialidade) {
      ctx.addIssue({ code: "custom", path: ["especialidade"], message: "Indique a especialidade do consultor." });
    }
  });
export type NovoUtilizadorInput = z.infer<typeof novoUtilizadorSchema>;

export const alterarPerfilSchema = z.object({
  userId: z.string().min(1),
  perfil: z.enum(PERFIS),
  /** Exigido quando a conta passa a "cliente" (Lei n.º 22/11). */
  consentimento: z.boolean().optional(),
});

export const redefinirPalavraPasseAdminSchema = z.object({
  userId: z.string().min(1),
  palavraPasse: palavraPasseSchema,
});

export const servicoSchema = z.object({
  nome: z.string().trim().min(3, "Indique o nome.").max(120),
  slug: z
    .string()
    .trim()
    .min(3)
    .max(80)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use só letras minúsculas, algarismos e hífens (ex.: planos-de-negocio)."),
  descricao: z.string().trim().min(10, "Descreva o serviço (mín. 10 caracteres).").max(2000),
  precoReferencia: z
    .string()
    .trim()
    .regex(/^\d{1,12}(\.\d{1,2})?$/, "Valor inválido. Use ponto para os cêntimos (ex.: 85000 ou 85000.50)."),
  duracaoMin: z
    .number("Indique a duração em minutos.")
    .int("Indique minutos inteiros.")
    .min(15, "Mínimo de 15 minutos.")
    .max(480, "Máximo de 8 horas."),
  ativo: z.boolean(),
});
export type ServicoInput = z.infer<typeof servicoSchema>;

/** "Planos de Negócio" → "planos-de-negocio" (sugestão automática no formulário). */
export function slugify(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
