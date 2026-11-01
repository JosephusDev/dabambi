# Dabambi Consultoria — website de gestão

Produto prático do TFC de Informática de Gestão: website institucional e plataforma de gestão da
**Dabambi Consultoria Empresarial** (Uíge, Angola). Inclui marcações online, agenda dos consultores,
pedidos com linha temporal, propostas com PDF, mensagens, notificações, painel de gestão, relatórios
em PDF/Excel e feedback.

> **Âmbito MVP:** a aplicação depende apenas do PostgreSQL. Envio de e-mails e upload de documentos
> ficaram de fora por decisão do cliente — ver [Fora do MVP](#fora-do-mvp).

- [Arquitectura (diagrama Mermaid)](docs/arquitectura.md)
- [Manual de utilização por perfil](docs/manual.md)

## Requisitos

- [Bun](https://bun.sh) ≥ 1.3
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (PostgreSQL de desenvolvimento)
- Node.js ≥ 20 (usado internamente pelo `next build`)

## Arranque local (passo a passo)

```bash
bun install
cp .env.example .env            # preencher BETTER_AUTH_SECRET e CRON_SECRET (ver abaixo)
bun run services:up             # PostgreSQL 16 no Docker, porta 5433
bun run db:migrate              # aplica as migrations SQL de ./drizzle
bun run db:seed                 # dados de demonstração + 6 meses de histórico (idempotente)
bun dev                         # http://localhost:3000
```

Gerar segredos: `openssl rand -base64 32` (ou `bunx auth@latest secret`).
O PostgreSQL usa a porta **5433** para não colidir com outras instalações (alterável com `POSTGRES_PORT`).
`bun run db:studio` abre o Drizzle Studio para inspeccionar a BD.

## Variáveis de ambiente

Validadas com Zod em `src/env.ts` (a aplicação não arranca se faltar alguma). Modelo em `.env.example`.

| Variável                | Uso                                                                                    |
| ----------------------- | -------------------------------------------------------------------------------------- |
| `DATABASE_URL`          | Ligação usada pela aplicação. Produção: string **pooled** do Neon.                     |
| `DATABASE_URL_UNPOOLED` | Ligação directa, só para migrations (Neon: endereço sem `-pooler`).                    |
| `DATABASE_URL_TEST`     | BD do `bun test` (`dabambi_test`, criada pelo Docker).                                 |
| `BETTER_AUTH_SECRET`    | Segredo das sessões (≥ 32 caracteres).                                                 |
| `BETTER_AUTH_URL`       | URL pública. Produção: o domínio; nos previews deixar vazio (usa `VERCEL_BRANCH_URL`). |
| `NEXT_PUBLIC_APP_URL`   | URL pública usada no SEO (sem segredos).                                               |
| `CRON_SECRET`           | Protege `/api/cron/lembretes`. Obrigatória em produção.                                |

## Credenciais de demonstração

Palavra-passe de todas as contas: **`Dabambi@2026`** (nomes, empresas e NIF fictícios).

| Perfil               | E-mail                                                                                   |
| -------------------- | ---------------------------------------------------------------------------------------- |
| Administrador        | `admin@dabambi.test`                                                                     |
| Consultores          | `kiala.nzinga@dabambi.test`, `teresa.mbala@dabambi.test`, `domingos.garcia@dabambi.test` |
| Cliente (empresa)    | `afonso.nsimba@exemplo.test` (Comercial Kimpa Vita, Lda)                                 |
| Cliente (particular) | `ana.ngunga@exemplo.test`                                                                |

## Scripts

| Comando                                                        | Descrição                                                                        |
| -------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `bun dev` / `bun run build` / `bun run start`                  | Desenvolvimento / build / produção local                                         |
| `bun run lint` / `bun run typecheck`                           | ESLint / TypeScript strict (sem `any`)                                           |
| `bun run test`                                                 | Testes dos serviços contra a BD `dabambi_test`                                   |
| `bun run test:e2e`                                             | Playwright CT01–CT10 (precisa de `bun run build` antes; usa a BD local com seed) |
| `bun run db:generate` / `db:migrate` / `db:seed` / `db:studio` | Drizzle                                                                          |
| `bun run services:up` / `services:down`                        | Liga/desliga o PostgreSQL do Docker                                              |

## Testes

- **`bun run test`** (84 testes): horários livres, marcações sob concorrência, permissões, propostas
  (totais, numeração, estados), PDF (CT07), relatórios PDF/Excel (CT08), mensagens, pedidos, feedback,
  lembretes idempotentes e protecção do cron.
- **`bun run test:e2e`** (Playwright, desktop e Pixel 7): CT01 login, CT02 registo e pesquisa, CT03/CT04
  marcação livre e ocupada (dois clientes ao mesmo tempo), CT05 confirmação notifica o cliente, CT07 PDF,
  CT08 exportações, CT09 isolamento do cliente, CT10 telemóvel. O **CT06 (upload)** está marcado como
  _skip_: o upload está fora do MVP.

## Deploy na Vercel

1. **Base de dados — Neon** (Vercel Marketplace → Neon, região `aws-eu-central-1`, a mesma de `fra1`).
   A integração cria `DATABASE_URL` (pooled) e `DATABASE_URL_UNPOOLED` em Production e Preview.
2. **Projecto Vercel**: importar o repositório GitHub. A Vercel detecta o Bun pelo `bun.lock`;
   Install `bun install`, Build `bun run build`. Região e cron já estão em `vercel.json`.
3. **Variáveis** (Production e Preview): `BETTER_AUTH_SECRET`, `CRON_SECRET`, `NEXT_PUBLIC_APP_URL`;
   `BETTER_AUTH_URL` só em Production (`https://dabambiconsultoria.co.ao`).
4. **Primeira vez:** `bun run db:migrate` e `bun run db:seed` com o `.env` a apontar para o Neon
   (`DATABASE_URL_UNPOOLED` = ligação directa).
5. **Migrations em cada deploy:** o workflow `.github/workflows/deploy.yml` aplica as migrations e só
   depois publica. Desligue o deploy automático de produção na Vercel e configure os segredos
   `DATABASE_URL_UNPOOLED`, `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`.
   Os previews não correm migrations (opcional: _branching_ do Neon para cada preview).
6. **Domínio:** Settings → Domains → `dabambiconsultoria.co.ao` (HTTPS automático).
7. **Cron de lembretes:** no plano Hobby corre 1×/dia às 07:00 UTC (08:00 em Luanda) e avisa as reuniões
   do dia seguinte. No plano Pro pode mudar para `"0 * * * *"` (de hora a hora) em `vercel.json`.

### Backups

- O Neon tem backups automáticos e _point-in-time restore_.
- `.github/workflows/backup.yml` faz um `pg_dump` nocturno **cifrado** (AES-256, segredo
  `BACKUP_PASSPHRASE`), guardado 30 dias como artefacto privado do GitHub e, opcionalmente, no
  Cloudflare R2 (`R2_BUCKET`, `R2_ENDPOINT`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`; com regra de
  ciclo de vida de 30 dias na pasta `backups/`).

## Estrutura

```
src/
├─ app/            rotas: (public), (auth), cliente, consultor, admin, api (auth, cron, PDF, relatórios)
├─ components/     ui (shadcn), layout, data-table, scheduling, proposals, requests, messages, admin…
├─ lib/            utilitários puros: formatação, datas de Luanda, dinheiro, perfis, validações Zod
├─ server/
│  ├─ auth/        Better Auth + requireRole()/requireClient()/requireStaff()
│  ├─ actions/     Server Actions (camada fina: sessão → Zod → serviço)
│  ├─ services/    regras de negócio (testadas com bun test)
│  ├─ db/          schema Drizzle, cliente, seed
│  ├─ pdf/ excel/  geração de PDF (@react-pdf/renderer) e Excel (exceljs)
├─ env.ts          validação das variáveis de ambiente
└─ proxy.ts        redireccionamento optimista por perfil (Next.js 16)
drizzle/           migrations SQL versionadas (0001 = exclusion constraint + índices trigram)
tests/             bun test       e2e/   Playwright       .github/workflows/  CI, deploy, backup
```

## Decisões técnicas (resumo para a defesa)

- **Duas camadas de autorização:** `proxy.ts` redirecciona cedo pelo perfil guardado no cookie de cache
  da sessão; cada página, Server Action e Route Handler valida a sessão no servidor (`requireRole()`).
  O `clientId`/`consultantId` vem sempre da sessão, nunca do browser.
- **Sobreposição de marcações garantida pela BD:** `EXCLUDE USING gist (consultant_id WITH =,
tstzrange(inicio, fim) WITH &&) WHERE (estado <> 'cancelada')`. Com 3+ pedidos simultâneos o
  PostgreSQL pode resolver por _deadlock_; a operação é repetida e o cliente recebe "horário ocupado".
- **Horários livres** = disponibilidade semanal − marcações, numa função pura testada à parte.
- **Propostas:** total recalculado no servidor em cêntimos (BigInt); numeração `PROP-AAAA-NNNN` com
  contador anual atómico (`INSERT … ON CONFLICT DO UPDATE … RETURNING`).
- **Datas** em `timestamptz` (UTC) e apresentadas em `Africa/Luanda`; agregações do painel em SQL com
  `AT TIME ZONE 'Africa/Luanda'`.
- **Sem WebSockets:** mensagens e notificações por polling de 25–30 s, pausado com o separador inactivo.
- **Rate limit em BD** (login, registo, contacto), porque em serverless a memória não é partilhada.
- **Páginas públicas estáticas/ISR** (rápidas com Internet fraca); CSP sem nonce para não as tornar dinâmicas.
- **Conteúdo do site editável** (`/admin/site`): textos num JSON por secção (`site_settings`) validado com
  Zod e fundido com o conteúdo de origem (um registo inválido nunca parte o site); imagens na própria BD
  (`media`, `bytea`), convertidas para WebP com `sharp` e servidas em `/api/media/[id]` com cache imutável.
  Ao publicar, `updateTag` limpa a cache e as páginas ISR regeneram-se.
- **PDF na Vercel:** `@react-pdf/renderer` fica externo (dentro do bundle usaria o React do servidor);
  o `rimraf` (dependência indirecta do `exceljs`) vai em `transpilePackages`, porque o atalho com hash que o
  Turbopack cria para ele ficava partido na função. O logótipo dos PDF/Excel está embutido
  (`scripts/gerar-logo-pdf.mjs`), já que a pasta `public/` não está no disco das funções.
- **Versões actuais das bibliotecas:** Next.js 16 (`proxy.ts`), TanStack Table v9, FullCalendar 7 (plugins em
  `@fullcalendar/react/*`, vistas como separadores), Zod 4, Tailwind 4, shadcn com `Field`.

## Fora do MVP

- **E-mail (Resend/SMTP):** sem verificação do e-mail no registo (conta activa de imediato); a recuperação
  de palavra-passe é feita pelo administrador; avisos e lembretes são **notificações internas** (sino).
- **Upload de documentos (S3/R2):** a secção Documentos não aparece; a tabela `documents` mantém-se no
  schema para reactivar sem nova modelação.
- **Trabalho futuro:** pagamentos online, chatbot, facturação certificada (AGT) e aplicação móvel nativa.
