/**
 * Utilitários dos testes E2E: contas de demonstração, sessões guardadas e acesso à BD.
 */
import { type Page, expect } from "@playwright/test";
import postgres from "postgres";

export const PALAVRA_PASSE = "Dabambi@2026";
export const CONTAS = {
  admin: "admin@dabambi.test",
  consultor: "kiala.nzinga@dabambi.test",
  consultor2: "domingos.garcia@dabambi.test",
  cliente: "afonso.nsimba@exemplo.test",
  cliente2: "celeste.manuel@exemplo.test",
} as const;
export type Conta = keyof typeof CONTAS;

export const sessao = (conta: Conta) => `e2e/.auth/${conta}.json`;

/** Ligação directa à BD (mesma do servidor de teste) para preparar dados e verificar efeitos. */
export function bd() {
  return postgres(process.env.DATABASE_URL_E2E ?? "postgres://dabambi:dabambi@localhost:5433/dabambi", {
    max: 1,
    prepare: false,
    onnotice: () => {},
  });
}

/** Limpa os contadores de rate limit (os testes fazem vários logins seguidos a partir do mesmo IP). */
export async function limparRateLimit() {
  const sql = bd();
  await sql`delete from rate_limit`;
  await sql.end();
}

export async function entrar(page: Page, email: string, palavraPasse = PALAVRA_PASSE) {
  await page.goto("/entrar");
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Palavra-passe").fill(palavraPasse);
  await page.getByRole("button", { name: "Entrar" }).click();
}

/** Garante que a página não tem scroll horizontal (layout de telemóvel correcto). */
export async function semScrollHorizontal(page: Page) {
  const larguras = await page.evaluate(() => ({
    doc: document.documentElement.scrollWidth,
    janela: window.innerWidth,
  }));
  expect(larguras.doc).toBeLessThanOrEqual(larguras.janela + 1);
}
