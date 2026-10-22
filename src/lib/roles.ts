/**
 * Perfis e regras de acesso por área.
 * Este módulo é puro (sem dependências de servidor) para poder ser usado no proxy,
 * nos componentes e nos testes.
 */

export const ROLES = ["admin", "consultor", "cliente"] as const;
export type Role = (typeof ROLES)[number];

export function isRole(value: unknown): value is Role {
  return typeof value === "string" && (ROLES as readonly string[]).includes(value);
}

/** Página inicial de cada perfil após o login. */
export const ROLE_HOME: Record<Role, string> = {
  admin: "/admin",
  consultor: "/consultor",
  cliente: "/cliente",
};

export const ROLE_LABEL: Record<Role, string> = {
  admin: "Administrador",
  consultor: "Consultor",
  cliente: "Cliente",
};

/** Prefixos das áreas autenticadas e o perfil exigido em cada uma. */
const AREA_ROLES: ReadonlyArray<{ prefix: string; roles: readonly Role[] }> = [
  { prefix: "/admin", roles: ["admin"] },
  { prefix: "/consultor", roles: ["consultor"] },
  { prefix: "/cliente", roles: ["cliente"] },
];

/** Perfis autorizados para um caminho, ou `null` se o caminho for público. */
export function rolesForPath(pathname: string): readonly Role[] | null {
  const area = AREA_ROLES.find((a) => pathname === a.prefix || pathname.startsWith(`${a.prefix}/`));
  return area ? area.roles : null;
}

export function canAccessPath(role: Role, pathname: string): boolean {
  const roles = rolesForPath(pathname);
  return roles === null || roles.includes(role);
}

/**
 * Valida um `callbackUrl` vindo da query string: só aceita caminhos internos
 * (evita "open redirect" para sites externos, OWASP A01).
 */
export function safeCallbackUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return null;
  return value;
}
