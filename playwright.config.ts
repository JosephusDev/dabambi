/**
 * Testes ponta-a-ponta (CT01–CT10) com Playwright.
 *
 * Correm contra o build de produção local e a BD de DESENVOLVIMENTO do Docker (com o seed):
 *   bun run services:up && bun run db:migrate && bun run db:seed
 *   bun run build && bun run test:e2e
 * O projecto "setup" faz login uma vez por perfil e guarda a sessão (evita o rate limit de login).
 */
import { defineConfig, devices } from "@playwright/test";

const PORTA = 3200;
const BASE = `http://localhost:${PORTA}`;
const DB_E2E = process.env.DATABASE_URL_E2E ?? "postgres://dabambi:dabambi@localhost:5433/dabambi";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  // Primeiro pedido com o servidor e a BD "a frio" pode demorar mais do que os 5 s por omissão.
  expect: { timeout: 15_000 },
  reporter: [["list"], ["html", { open: "never" }]],
  use: { baseURL: BASE, locale: "pt-PT", timezoneId: "Africa/Luanda", trace: "retain-on-failure" },
  projects: [
    { name: "setup", testMatch: /auth\.setup\.ts/ },
    { name: "desktop", use: { ...devices["Desktop Chrome"] }, dependencies: ["setup"], testIgnore: /mobile\.spec\.ts/ },
    { name: "telemovel", use: { ...devices["Pixel 7"] }, dependencies: ["setup"], testMatch: /mobile\.spec\.ts/ },
  ],
  webServer: {
    command: `bunx next start -p ${PORTA}`,
    url: BASE,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: { DATABASE_URL: DB_E2E, BETTER_AUTH_URL: BASE },
  },
});
