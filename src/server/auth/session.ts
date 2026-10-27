/**
 * Camada AUTORITATIVA de autorização (segunda camada; a primeira é o proxy.ts).
 *
 * Todas as páginas protegidas, Server Actions e Route Handlers chamam estes helpers.
 * A sessão é lida e validada no servidor em cada pedido — nunca se confia no browser.
 */
import "server-only";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { isRole, ROLE_HOME, type Role } from "@/lib/roles";
import { db } from "@/server/db/client";
import { clients, consultants } from "@/server/db/schema";
import { auth } from "./auth";

/** Sessão actual (memorizada durante o pedido com `cache`, para não repetir a consulta). */
export const getSession = cache(async () => {
  return auth.api.getSession({ headers: await headers() });
});

export type AuthContext = {
  userId: string;
  role: Role;
  name: string;
  email: string;
};

function toContext(session: NonNullable<Awaited<ReturnType<typeof getSession>>>): AuthContext | null {
  const role = session.user.role;
  if (!isRole(role) || session.user.banned) return null;
  return { userId: session.user.id, role, name: session.user.name, email: session.user.email };
}

/** Exige sessão válida; caso contrário redirecciona para o login. */
export async function requireUser(): Promise<AuthContext> {
  const session = await getSession();
  const ctx = session ? toContext(session) : null;
  if (!ctx) redirect("/entrar");
  return ctx;
}

/**
 * Exige um dos perfis indicados. Usar em páginas e Server Actions.
 * Se o perfil não for autorizado, envia o utilizador para a sua própria área.
 */
export async function requireRole(...allowed: Role[]): Promise<AuthContext> {
  const ctx = await requireUser();
  if (!allowed.includes(ctx.role)) redirect(ROLE_HOME[ctx.role]);
  return ctx;
}

/** Variante para Route Handlers: devolve uma Response 401/403 em vez de redireccionar. */
export async function requireRoleApi(
  ...allowed: Role[]
): Promise<{ ok: true; ctx: AuthContext } | { ok: false; response: Response }> {
  const session = await getSession();
  const ctx = session ? toContext(session) : null;
  if (!ctx) return { ok: false, response: Response.json({ error: "Sessão inválida." }, { status: 401 }) };
  if (!allowed.includes(ctx.role)) {
    return { ok: false, response: Response.json({ error: "Sem permissão." }, { status: 403 }) };
  }
  return { ok: true, ctx };
}

/**
 * Contexto do cliente autenticado com o `clientId` DERIVADO DA SESSÃO.
 * Os serviços filtram sempre por este id — nunca por um id enviado pelo browser.
 */
export const requireClient = cache(async () => {
  const ctx = await requireRole("cliente");
  const client = await db.query.clients.findFirst({ columns: { id: true }, where: eq(clients.userId, ctx.userId) });
  if (!client) redirect("/entrar?erro=perfil");
  return { ...ctx, clientId: client.id };
});

/** Contexto do consultor autenticado com o `consultantId` derivado da sessão. */
export const requireConsultant = cache(async () => {
  const ctx = await requireRole("consultor");
  const consultant = await db.query.consultants.findFirst({
    columns: { id: true },
    where: eq(consultants.userId, ctx.userId),
  });
  if (!consultant) redirect("/entrar?erro=perfil");
  return { ...ctx, consultantId: consultant.id };
});

/**
 * Contexto da equipa (admin ou consultor). Para o consultor inclui o consultantId da sessão,
 * usado pelos serviços para limitar o que ele vê e altera.
 */
export const requireStaff = cache(async () => {
  const ctx = await requireRole("admin", "consultor");
  if (ctx.role === "consultor") {
    const consultant = await db.query.consultants.findFirst({
      columns: { id: true },
      where: eq(consultants.userId, ctx.userId),
    });
    if (!consultant) redirect("/entrar?erro=perfil");
    return { userId: ctx.userId, name: ctx.name, role: "consultor" as const, consultantId: consultant.id };
  }
  return { userId: ctx.userId, name: ctx.name, role: "admin" as const, consultantId: undefined };
});

/** Contexto das mensagens para qualquer perfil autenticado. */
export async function requireMessagingCtx() {
  const ctx = await requireUser();
  if (ctx.role === "cliente") {
    const c = await requireClient();
    return { role: "cliente" as const, userId: c.userId, clientId: c.clientId };
  }
  if (ctx.role === "consultor") {
    const c = await requireConsultant();
    return { role: "consultor" as const, userId: c.userId, consultantId: c.consultantId };
  }
  return { role: "admin" as const, userId: ctx.userId };
}
