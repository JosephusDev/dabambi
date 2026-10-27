/**
 * Faz login uma vez com cada conta de demonstração e guarda a sessão em e2e/.auth/.
 */
import { expect, test as setup } from "@playwright/test";
import { CONTAS, type Conta, entrar, limparRateLimit, sessao } from "./helpers";

const DESTINO: Record<Conta, RegExp> = {
  admin: /\/admin$/,
  consultor: /\/consultor$/,
  consultor2: /\/consultor$/,
  cliente: /\/cliente$/,
  cliente2: /\/cliente$/,
};

// Aquece o servidor acabado de arrancar (ligações à BD, primeiras páginas) antes dos logins.
setup("aquecer o servidor", async ({ request }) => {
  for (const rota of ["/", "/entrar", "/api/auth/get-session"]) {
    expect((await request.get(rota)).status()).toBeLessThan(500);
  }
});

for (const conta of Object.keys(CONTAS) as Conta[]) {
  setup(`sessão: ${conta}`, async ({ page }) => {
    await limparRateLimit();
    await entrar(page, CONTAS[conta]);
    await expect(page).toHaveURL(DESTINO[conta], { timeout: 30_000 });
    await page.context().storageState({ path: sessao(conta) });
  });
}
