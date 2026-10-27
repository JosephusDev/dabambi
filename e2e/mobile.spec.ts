/**
 * CT10 — layout em viewport de telemóvel (Pixel 7): sem scroll horizontal, menu móvel e
 * páginas principais utilizáveis.
 */
import { expect, test } from "@playwright/test";
import { semScrollHorizontal, sessao } from "./helpers";

test("CT10 site público em telemóvel", async ({ page }) => {
  for (const rota of ["/", "/servicos", "/contactos", "/registar"]) {
    await page.goto(rota);
    await semScrollHorizontal(page);
  }
  await page.goto("/");
  await page.getByRole("button", { name: "Abrir menu" }).click();
  await expect(page.getByRole("navigation", { name: "Principal (telemóvel)" })).toBeVisible();
  await page.getByRole("navigation", { name: "Principal (telemóvel)" }).getByRole("link", { name: "Serviços" }).click();
  await expect(page).toHaveURL(/\/servicos$/);
});

test.describe("CT10 áreas autenticadas em telemóvel", () => {
  test.use({ storageState: sessao("cliente") });

  test("painel, marcação e mensagens sem scroll horizontal", async ({ page }) => {
    for (const rota of [
      "/cliente",
      "/cliente/marcar",
      "/cliente/marcacoes",
      "/cliente/pedidos",
      "/cliente/propostas",
      "/cliente/mensagens",
    ]) {
      await page.goto(rota);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await semScrollHorizontal(page);
    }
    // A sidebar abre como painel lateral no telemóvel.
    await page.getByRole("button", { name: /menu/i }).first().click();
    await expect(page.getByRole("link", { name: "Marcar reunião" })).toBeVisible();
  });
});
