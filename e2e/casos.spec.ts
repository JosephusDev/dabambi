/**
 * Casos de teste CT01–CT09 (o CT10, telemóvel, está em mobile.spec.ts).
 */
import { expect, type Page, test } from "@playwright/test";
import { bd, CONTAS, entrar, limparRateLimit, sessao } from "./helpers";

/** Assistente de marcação até ao passo "Horário" do primeiro dia com vagas. Devolve a hora mostrada. */
async function irAteHorario(page: Page, servico: string, consultor: string) {
  await page.goto("/cliente/marcar");
  await page.getByText(servico, { exact: true }).click();
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.getByText(consultor).click();
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.locator("button[data-day]:not([disabled])").first().click();
  const semVagas = page.getByText("Sem vagas neste dia");
  const horario = page.getByRole("radio").first();
  await expect(semVagas.or(horario)).toBeVisible({ timeout: 20_000 });
  if (await semVagas.isVisible()) {
    await page.getByRole("button", { name: "Ver horários dessa data" }).click();
    await expect(horario).toBeVisible({ timeout: 20_000 });
  }
  return horario;
}

test.describe("CT01 — login", () => {
  test.beforeEach(limparRateLimit);

  test("credenciais válidas levam à área do perfil", async ({ page }) => {
    await entrar(page, CONTAS.admin);
    await expect(page).toHaveURL(/\/admin$/);
    await expect(page.getByRole("heading", { name: "Painel de gestão" })).toBeVisible();
  });

  test("credenciais inválidas mostram erro e não entram", async ({ page }) => {
    await entrar(page, CONTAS.admin, "palavra-errada-1");
    await expect(page.getByRole("form", { name: "Entrar" }).getByRole("alert")).toContainText(
      "E-mail ou palavra-passe incorrectos",
    );
    await expect(page).toHaveURL(/\/entrar/);
  });
});

test.describe("CT02 — registar e pesquisar cliente", () => {
  test("registo com consentimento e pesquisa pelo administrador", async ({ browser }) => {
    await limparRateLimit();
    const marca = Date.now();
    const email = `e2e.${marca}@exemplo.test`;
    const nome = `Cliente E2E ${marca}`;
    const novo = await browser.newContext();
    const p = await novo.newPage();
    await p.goto("/registar");
    await p.getByLabel("Nome completo").fill(nome);
    await p.getByLabel("E-mail").fill(email);
    await p.getByLabel("Telefone").fill("923 555 777");
    await p.getByLabel("Palavra-passe", { exact: true }).fill("Segura2026");
    await p.getByLabel("Confirmar palavra-passe").fill("Segura2026");

    // Sem consentimento o registo é recusado.
    await p.getByRole("button", { name: "Criar conta" }).click();
    await expect(p.getByText("Tem de aceitar a Política de Privacidade")).toBeVisible();

    await p.getByRole("checkbox").check();
    await p.getByRole("button", { name: "Criar conta" }).click();
    await expect(p).toHaveURL(/\/cliente$/, { timeout: 20_000 });
    await novo.close();

    const admin = await browser.newContext({ storageState: sessao("admin") });
    const a = await admin.newPage();
    await a.goto("/admin/clientes");
    await a.getByPlaceholder("Pesquisar clientes…").fill(email);
    // A pesquisa é feita no servidor: espera pelo parâmetro no URL e pelo resultado único.
    await a.waitForURL(/q=/);
    await expect(a.getByRole("link", { name: new RegExp(nome) })).toBeVisible();
    await expect(a.locator("tbody tr")).toHaveCount(1);
    await admin.close();
  });
});

test.describe("CT03/CT04/CT05 — marcações", () => {
  test("CT03 marcar em horário livre fica pendente; CT04 o mesmo horário é recusado a outro cliente", async ({
    browser,
  }) => {
    const c1 = await browser.newContext({ storageState: sessao("cliente") });
    const c2 = await browser.newContext({ storageState: sessao("cliente2") });
    const p1 = await c1.newPage();
    const p2 = await c2.newPage();

    // Os dois clientes vêem o mesmo primeiro horário livre do mesmo consultor.
    const h1 = await irAteHorario(p1, "Recursos humanos", "Domingos Ndombele Garcia");
    const h2 = await irAteHorario(p2, "Recursos humanos", "Domingos Ndombele Garcia");
    await expect(h2).toHaveText((await h1.textContent()) ?? "");

    for (const [p, h] of [
      [p1, h1],
      [p2, h2],
    ] as const) {
      await h.click();
      await p.getByRole("button", { name: "Continuar" }).click();
    }

    // CT03: o primeiro confirma → marcação registada como pendente.
    await p1.getByRole("button", { name: "Confirmar marcação" }).click();
    await expect(p1.getByText("Marcação registada!")).toBeVisible({ timeout: 15_000 });
    await expect(p1.getByText("pendente")).toBeVisible();

    // CT04: o segundo tenta o mesmo horário → recusado com mensagem amigável, nada é gravado.
    await p2.getByRole("button", { name: "Confirmar marcação" }).click();
    await expect(p2.getByText(/já não está disponível|acabou de ser ocupado/)).toBeVisible({ timeout: 15_000 });
    await expect(p2.getByText("Marcação registada!")).toHaveCount(0);

    await c1.close();
    await c2.close();
  });

  test("CT05 a confirmação pelo consultor notifica o cliente (notificação interna no MVP)", async ({ browser }) => {
    // Usa a marcação pendente criada no CT03 (cliente Afonso com o consultor Domingos).
    const sql = bd();
    const [m] = await sql<{ id: string; inicio: Date }[]>`
      select a.id, a.inicio from appointments a
      join consultants k on k.id = a.consultant_id join "user" u on u.id = k.user_id
      join clients c on c.id = a.client_id join "user" cu on cu.id = c.user_id
      where u.email = ${CONTAS.consultor2} and cu.email = ${CONTAS.cliente}
        and a.estado = 'pendente' and a.inicio > now()
      order by a.criado_em desc limit 1`;
    expect(m, "o CT03 devia ter criado uma marcação pendente").toBeTruthy();
    const contar = async () => {
      const [r] = await sql<{ n: number }[]>`
        select count(*)::int n from notifications n join "user" u on u.id = n.user_id
        where u.email = ${CONTAS.cliente} and n.titulo like '%foi confirmada%'`;
      return r?.n ?? 0;
    };
    const antes = await contar();

    const k = await browser.newContext({ storageState: sessao("consultor2") });
    const page = await k.newPage();
    await page.goto("/consultor");
    const agenda = page.locator(".agenda-dabambi");
    await agenda.getByRole("tab", { name: "Agenda" }).first().click();
    // Identifica a marcação exacta pela data/hora mostrada no painel (pode haver várias do mesmo cliente).
    // Data E hora (o mesmo dia pode ter várias marcações do cliente), no formato do painel: "28/10/2026 12:00".
    const tz = { timeZone: "Africa/Luanda" } as const;
    const quando = `${new Intl.DateTimeFormat("pt-AO", { ...tz, day: "2-digit", month: "2-digit", year: "numeric" }).format(m?.inicio)} ${new Intl.DateTimeFormat("pt-AO", { ...tz, hour: "2-digit", minute: "2-digit", hour12: false }).format(m?.inicio)}`;
    const painel = page.getByRole("dialog");
    let encontrada = false;
    // Percorre as semanas seguintes; em cada uma abre os eventos do cliente até achar a pendente.
    for (let semana = 0; semana < 8 && !encontrada; semana++) {
      const eventos = agenda.getByText("Comercial Kimpa Vita");
      for (let i = 0; i < (await eventos.count()) && !encontrada; i++) {
        await eventos.nth(i).click();
        await expect(painel).toBeVisible();
        const confirmar = painel.getByRole("button", { name: "Confirmar" });
        if ((await painel.textContent())?.includes(quando) && (await confirmar.count()) > 0) {
          await confirmar.click();
          encontrada = true;
        } else {
          await page.keyboard.press("Escape");
          await expect(painel).toBeHidden();
        }
      }
      if (!encontrada) {
        await agenda
          .getByRole("button", { name: /Seguinte/ })
          .first()
          .click();
        await page.waitForTimeout(600);
      }
    }
    expect(encontrada, `marcação pendente de ${quando} visível na agenda`).toBe(true);
    await expect(page.getByText("Marcação confirmada.")).toBeVisible();

    // O cliente recebe a notificação interna (no MVP substitui o e-mail).
    await expect.poll(contar).toBeGreaterThan(antes);
    const [estado] = await sql<{ estado: string }[]>`select estado from appointments where id = ${m?.id ?? ""}`;
    expect(estado?.estado).toBe("confirmada");
    await sql.end();
    await k.close();
  });
});

test("CT06 — upload de ficheiros", () => {
  test.skip(true, "Fora do âmbito do MVP: o upload de documentos (S3/R2) foi desactivado por decisão do cliente.");
});

test.describe("CT07/CT08 — documentos gerados", () => {
  test.use({ storageState: sessao("admin") });

  test("CT07 gera o PDF de uma proposta", async ({ request }) => {
    const sql = bd();
    const [p] = await sql<{ id: string }[]>`select id from proposals order by criado_em limit 1`;
    await sql.end();
    const r = await request.get(`/api/propostas/${p?.id}/pdf`);
    expect(r.status()).toBe(200);
    expect(r.headers()["content-type"]).toBe("application/pdf");
    expect((await r.body()).subarray(0, 5).toString()).toBe("%PDF-");
  });

  test("CT08 exporta o relatório mensal em PDF e Excel", async ({ page, request }) => {
    await page.goto("/admin/relatorios");
    await expect(page.getByRole("link", { name: "Exportar PDF" })).toBeVisible();
    const hoje = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Luanda" }).format(new Date());
    const de = `${hoje.slice(0, 8)}01`;
    const pdf = await request.get(`/api/relatorios/atendimentos?formato=pdf&de=${de}&ate=${hoje}`);
    expect(pdf.status()).toBe(200);
    expect(pdf.headers()["content-type"]).toBe("application/pdf");
    const xlsx = await request.get(`/api/relatorios/atendimentos?formato=xlsx&de=${de}&ate=${hoje}`);
    expect(xlsx.status()).toBe(200);
    expect(xlsx.headers()["content-type"]).toContain("spreadsheetml");
    expect((await xlsx.body()).subarray(0, 2).toString()).toBe("PK");
  });
});

test.describe("CT09 — um cliente não acede à gestão", () => {
  test.use({ storageState: sessao("cliente") });

  test("páginas de /admin redireccionam para a área do cliente", async ({ page }) => {
    for (const rota of ["/admin", "/admin/utilizadores", "/admin/relatorios", "/consultor"]) {
      await page.goto(rota);
      await expect(page).toHaveURL(/\/cliente$/);
    }
  });

  test("APIs e acções de gestão são recusadas", async ({ request }) => {
    const hoje = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Luanda" }).format(new Date());
    expect((await request.get(`/api/relatorios/clientes?formato=xlsx&de=${hoje}&ate=${hoje}`)).status()).toBe(403);
    expect((await request.get("/api/auth/admin/list-users")).status()).toBe(403);
    // Proposta de OUTRO cliente: 404 (nem se revela que existe).
    const sql = bd();
    const [alheia] = await sql<{ id: string }[]>`
      select p.id from proposals p join clients c on c.id = p.client_id join "user" u on u.id = c.user_id
      where u.email <> ${CONTAS.cliente} and p.estado <> 'rascunho' limit 1`;
    await sql.end();
    expect((await request.get(`/api/propostas/${alheia?.id}/pdf`)).status()).toBe(404);
  });
});
