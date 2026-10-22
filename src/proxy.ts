/**
 * Proxy (antigo "middleware" — renomeado no Next.js 16). Corre no runtime Node.js.
 *
 * PRIMEIRA camada de defesa, apenas OPTIMISTA: lê os cookies sem ir à BD e
 * redirecciona cedo (UX rápida). A verificação real é feita em cada página,
 * Server Action e Route Handler por `requireRole()` (src/server/auth/session.ts).
 */
import { getCookieCache, getSessionCookie } from "better-auth/cookies";
import { type NextRequest, NextResponse } from "next/server";
import { canAccessPath, isRole, ROLE_HOME, rolesForPath } from "@/lib/roles";

const AUTH_PAGES = ["/entrar", "/registar"];

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const hasSession = Boolean(getSessionCookie(request));
  const protegido = rolesForPath(pathname) !== null || pathname === "/area-reservada";

  // 1) Área protegida sem cookie de sessão → login, guardando o destino pretendido.
  if (protegido && !hasSession) {
    const url = new URL("/entrar", request.url);
    url.searchParams.set("callbackUrl", `${pathname}${search}`);
    return NextResponse.redirect(url);
  }

  if (!hasSession) return NextResponse.next();

  // 2) Com sessão: o cookie de cache (assinado) diz-nos o perfil sem consultar a BD.
  //    Se tiver expirado (5 min), deixamos passar — a página valida no servidor.
  const cached = await getCookieCache(request);
  const role = cached?.user && "role" in cached.user ? cached.user.role : undefined;
  if (!isRole(role)) return NextResponse.next();

  // 3) Perfil errado para a área → vai para a sua própria área.
  if (!canAccessPath(role, pathname)) {
    return NextResponse.redirect(new URL(ROLE_HOME[role], request.url));
  }

  // 4) Já autenticado a abrir o login/registo → vai directo para a sua área.
  if (AUTH_PAGES.includes(pathname)) {
    return NextResponse.redirect(new URL(ROLE_HOME[role], request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/consultor/:path*", "/cliente/:path*", "/area-reservada", "/entrar", "/registar"],
};
