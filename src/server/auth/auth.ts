/**
 * Configuração do Better Auth.
 *
 * - E-mail/palavra-passe com verificação obrigatória e recuperação por e-mail.
 * - Plugin `admin`: perfis admin | consultor | cliente e banir/activar contas.
 * - Rate limit guardado na BD (tabela rate_limit): em serverless a memória não é
 *   partilhada entre instâncias, por isso um contador em memória não protegeria nada.
 * - Cookies httpOnly, sameSite=lax e secure em HTTPS (por omissão do Better Auth).
 */
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { admin } from "better-auth/plugins";
import { appBaseUrl, env } from "@/env";
import { ResetPasswordEmail } from "@/emails/reset-password";
import { VerifyEmail } from "@/emails/verify-email";
import { normalizePhone } from "@/lib/validations/common";
import { db } from "@/server/db/client";
import * as schema from "@/server/db/schema";
import { sendEmail } from "@/server/email/send-email";
import { ac, roles } from "@/lib/permissions";
import { createClientProfileFromSignUp, validateSignUpBody } from "./sign-up";

/** Origens autorizadas a chamar a API de autenticação (protecção CSRF). */
const trustedOrigins = [
  appBaseUrl,
  env.VERCEL_URL ? `https://${env.VERCEL_URL}` : null,
  env.VERCEL_BRANCH_URL ? `https://${env.VERCEL_BRANCH_URL}` : null,
  env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${env.VERCEL_PROJECT_PRODUCTION_URL}` : null,
].filter((o): o is string => Boolean(o));

export const auth = betterAuth({
  appName: "Dabambi Consultoria",
  baseURL: appBaseUrl,
  secret: env.BETTER_AUTH_SECRET,
  trustedOrigins,

  database: drizzleAdapter(db, { provider: "pg", schema }),

  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    // Após redefinir a palavra-passe, termina todas as sessões abertas (ex.: num computador partilhado).
    revokeSessionsOnPasswordReset: true,
    resetPasswordTokenExpiresIn: 60 * 60,
    sendResetPassword: async ({ user, url }) => {
      await sendEmail({
        to: user.email,
        subject: "Redefinição da palavra-passe — Dabambi Consultoria",
        react: ResetPasswordEmail({ nome: user.name, url }),
      });
    },
  },

  emailVerification: {
    sendOnSignUp: true,
    sendOnSignIn: true,
    autoSignInAfterVerification: true,
    expiresIn: 60 * 60,
    sendVerificationEmail: async ({ user, url }) => {
      await sendEmail({
        to: user.email,
        subject: "Confirme o seu e-mail — Dabambi Consultoria",
        react: VerifyEmail({ nome: user.name, url }),
      });
    },
  },

  user: {
    additionalFields: {
      phone: {
        type: "string",
        required: false,
        input: true,
        transform: { input: (v) => (typeof v === "string" && v ? normalizePhone(v) : v) },
      },
    },
  },

  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 dias
    updateAge: 60 * 60 * 24, // renova a validade uma vez por dia de uso
    // Cópia assinada da sessão num cookie: permite ao proxy.ts conhecer o perfil sem ir à BD.
    cookieCache: { enabled: true, maxAge: 5 * 60 },
  },

  rateLimit: {
    enabled: true,
    storage: "database",
    window: 60,
    max: 100,
    customRules: {
      "/sign-in/email": { window: 60, max: 5 },
      "/sign-up/email": { window: 10 * 60, max: 5 },
      "/request-password-reset": { window: 10 * 60, max: 3 },
      "/send-verification-email": { window: 10 * 60, max: 3 },
    },
  },

  databaseHooks: {
    user: {
      create: {
        // Valida o registo público com o MESMO schema Zod do formulário.
        before: async (user, ctx) => {
          if (ctx?.path === "/sign-up/email") {
            const erro = await validateSignUpBody(ctx.body);
            if (erro) throw new APIError("BAD_REQUEST", { message: erro });
            // Conta criada pelo registo público é sempre de cliente (ninguém escolhe o próprio perfil).
            return { data: { ...user, role: "cliente" } };
          }
        },
        // Cria a ficha `clients` com a data do consentimento.
        after: async (user, ctx) => {
          if (ctx?.path === "/sign-up/email") {
            await createClientProfileFromSignUp(user.id, ctx.body);
          }
        },
      },
    },
  },

  plugins: [
    admin({
      ac,
      roles,
      defaultRole: "cliente",
      adminRoles: ["admin"],
      bannedUserMessage: "A sua conta está desactivada. Contacte a Dabambi Consultoria.",
    }),
    // Tem de ser o último plugin: aplica os cookies quando a API é chamada em Server Actions.
    nextCookies(),
  ],

  advanced: {
    // Atrás da Vercel o IP real do visitante chega neste cabeçalho.
    ipAddress: { ipAddressHeaders: ["x-forwarded-for", "x-real-ip"] },
  },
});

export type Session = typeof auth.$Infer.Session;
