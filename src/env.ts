/**
 * Validação das variáveis de ambiente do SERVIDOR com Zod.
 *
 * Porquê: um erro de configuração (ex.: segredo em falta) deve parar a aplicação
 * no arranque com uma mensagem clara, em vez de falhar mais tarde num pedido de um cliente.
 * Este ficheiro nunca deve ser importado em Client Components (contém segredos).
 */
import { z } from "zod";

if (typeof window !== "undefined") {
  throw new Error("src/env.ts só pode ser usado no servidor.");
}

const serverSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),

    // Base de dados
    DATABASE_URL: z.url(),
    DATABASE_URL_UNPOOLED: z.url().optional(),
    DATABASE_URL_TEST: z.url().optional(),

    // Better Auth
    BETTER_AUTH_SECRET: z.string().min(32, "BETTER_AUTH_SECRET deve ter pelo menos 32 caracteres."),
    BETTER_AUTH_URL: z
      .url()
      .optional()
      .or(z.literal("").transform(() => undefined)),

    // Variáveis injectadas pela Vercel (sem protocolo)
    VERCEL_ENV: z.enum(["development", "preview", "production"]).optional(),
    VERCEL_URL: z.string().optional(),
    VERCEL_BRANCH_URL: z.string().optional(),
    VERCEL_PROJECT_PRODUCTION_URL: z.string().optional(),

    // E-mail
    EMAIL_PROVIDER: z.enum(["smtp", "resend"]).default("smtp"),
    EMAIL_FROM: z.string().min(3),
    ADMIN_NOTIFY_EMAIL: z.email(),
    SMTP_HOST: z.string().default("localhost"),
    SMTP_PORT: z.coerce.number().int().positive().default(1025),
    RESEND_API_KEY: z.string().optional(),

    // Armazenamento S3 (MinIO / Cloudflare R2)
    S3_ENDPOINT: z.url(),
    S3_REGION: z.string().default("auto"),
    S3_ACCESS_KEY_ID: z.string().min(1),
    S3_SECRET_ACCESS_KEY: z.string().min(1),
    S3_BUCKET: z.string().min(3),
    S3_FORCE_PATH_STYLE: z.stringbool().default(false),

    // Cron
    CRON_SECRET: z
      .string()
      .min(16)
      .optional()
      .or(z.literal("").transform(() => undefined)),
  })
  .superRefine((env, ctx) => {
    if (env.EMAIL_PROVIDER === "resend" && !env.RESEND_API_KEY) {
      ctx.addIssue({ code: "custom", path: ["RESEND_API_KEY"], message: "Obrigatória quando EMAIL_PROVIDER=resend." });
    }
    if (env.VERCEL_ENV === "production" && !env.CRON_SECRET) {
      ctx.addIssue({ code: "custom", path: ["CRON_SECRET"], message: "Obrigatória em produção." });
    }
  });

export type ServerEnv = z.infer<typeof serverSchema>;

function parseEnv(): ServerEnv {
  const result = serverSchema.safeParse(process.env);
  if (!result.success) {
    // Mostra só os nomes das variáveis e o problema — nunca os valores (podem ser segredos).
    const problemas = result.error.issues.map((i) => `  - ${i.path.join(".")}: ${i.message}`).join("\n");
    throw new Error(`Variáveis de ambiente inválidas:\n${problemas}`);
  }
  return result.data;
}

export const env = parseEnv();

/**
 * URL base da aplicação usada pelo Better Auth e nos links dos e-mails.
 * Produção: BETTER_AUTH_URL. Previews da Vercel: URL do branch. Local: localhost.
 */
export const appBaseUrl: string = (() => {
  if (env.BETTER_AUTH_URL) return env.BETTER_AUTH_URL.replace(/\/$/, "");
  if (env.VERCEL_BRANCH_URL) return `https://${env.VERCEL_BRANCH_URL}`;
  if (env.VERCEL_URL) return `https://${env.VERCEL_URL}`;
  return "http://localhost:3000";
})();
