/**
 * CT09 (regras): cada perfil só acede à sua área; callbackUrl externo é recusado.
 */
import { describe, expect, test } from "bun:test";
import { canAccessPath, isRole, ROLE_HOME, rolesForPath, safeCallbackUrl } from "@/lib/roles";

describe("controlo de acesso por área", () => {
  test("cliente não acede a /admin nem a /consultor", () => {
    expect(canAccessPath("cliente", "/admin")).toBe(false);
    expect(canAccessPath("cliente", "/admin/utilizadores")).toBe(false);
    expect(canAccessPath("cliente", "/consultor")).toBe(false);
    expect(canAccessPath("cliente", "/cliente/documentos")).toBe(true);
  });

  test("admin e consultor ficam nas suas áreas", () => {
    expect(canAccessPath("admin", "/admin/servicos")).toBe(true);
    expect(canAccessPath("admin", "/cliente")).toBe(false);
    expect(canAccessPath("consultor", "/consultor/disponibilidade")).toBe(true);
    expect(canAccessPath("consultor", "/admin")).toBe(false);
  });

  test("prefixos parecidos não enganam a verificação", () => {
    expect(rolesForPath("/administracao")).toBeNull();
    expect(rolesForPath("/clientes-vip")).toBeNull();
  });

  test("páginas públicas são acessíveis a todos", () => {
    expect(rolesForPath("/")).toBeNull();
    expect(canAccessPath("cliente", "/servicos")).toBe(true);
  });

  test("cada perfil tem uma página inicial", () => {
    expect(ROLE_HOME.admin).toBe("/admin");
    expect(ROLE_HOME.consultor).toBe("/consultor");
    expect(ROLE_HOME.cliente).toBe("/cliente");
    expect(isRole("cliente")).toBe(true);
    expect(isRole("user")).toBe(false);
  });

  test("callbackUrl só aceita caminhos internos (sem open redirect)", () => {
    expect(safeCallbackUrl("/cliente/marcar")).toBe("/cliente/marcar");
    expect(safeCallbackUrl("https://site-malicioso.com")).toBeNull();
    expect(safeCallbackUrl("//site-malicioso.com")).toBeNull();
    expect(safeCallbackUrl("/\\site-malicioso.com")).toBeNull();
    expect(safeCallbackUrl(null)).toBeNull();
  });
});
