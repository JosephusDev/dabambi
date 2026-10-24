# Dabambi Consultoria — website de gestão

Produto prático do TFC de Informática de Gestão: website institucional + plataforma de gestão
(marcações, pedidos, documentos, propostas, mensagens e painel) da Dabambi Consultoria, Uíge — Angola.

> Estado: **Iteração 1** concluída (ambiente, schema, autenticação, perfis e páginas públicas).
>
> **Âmbito MVP:** a aplicação depende apenas do PostgreSQL. Envio de e-mails (verificação, recuperação,
> notificações) e upload de documentos ficam fora do MVP — ver «Fora do MVP» abaixo.
> O README completo (deploy, Neon, R2, Resend, backups, manual por perfil e arquitectura) é entregue na Iteração 4.

## Requisitos

- [Bun](https://bun.sh) ≥ 1.3
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (PostgreSQL)
- Node.js ≥ 20 (usado internamente pelo `next build`)

## Arranque local

```bash
bun install
cp .env.example .env            # depois preencher BETTER_AUTH_SECRET e CRON_SECRET
bun run services:up             # PostgreSQL na porta 5433
bun run db:migrate              # aplica as migrations SQL em ./drizzle
bun run db:seed                 # dados de demonstração (idempotente)
bun dev                         # http://localhost:3000
```

Gerar segredos: `openssl rand -base64 32` (ou `bunx auth@latest secret`).

| Serviço        | Endereço              |
| -------------- | --------------------- |
| Aplicação      | http://localhost:3000 |
| Drizzle Studio | `bun run db:studio`   |

O PostgreSQL usa a porta **5433** no anfitrião para não colidir com outras instalações locais
(alterável com `POSTGRES_PORT` no ambiente do Docker Compose, actualizando também o `.env`).

## Credenciais de demonstração

Palavra-passe de todas as contas: **`Dabambi@2026`**

| Perfil               | E-mail                                                                                   |
| -------------------- | ---------------------------------------------------------------------------------------- |
| Administrador        | `admin@dabambi.test`                                                                     |
| Consultor            | `kiala.nzinga@dabambi.test`, `teresa.mbala@dabambi.test`, `domingos.garcia@dabambi.test` |
| Cliente (empresa)    | `afonso.nsimba@exemplo.test` (Comercial Kimpa Vita, Lda)                                 |
| Cliente (particular) | `ana.ngunga@exemplo.test`                                                                |

Todos os nomes, empresas e NIF são fictícios.

## Scripts

| Comando                                                        | Descrição                                                    |
| -------------------------------------------------------------- | ------------------------------------------------------------ |
| `bun dev` / `bun run build` / `bun run start`                  | Desenvolvimento / build / produção local                     |
| `bun run lint` / `bun run typecheck`                           | ESLint / TypeScript strict                                   |
| `bun test`                                                     | Testes dos serviços (usa a BD `dabambi_test` do Docker)      |
| `bun run test:e2e`                                             | Playwright (Iteração 4)                                      |
| `bun run db:generate` / `db:migrate` / `db:seed` / `db:studio` | Drizzle                                                      |
| `bun run auth:schema`                                          | Regenera o schema do Better Auth com o CLI (para comparação) |

## Estrutura

```
src/
├─ app/            rotas (public), (auth), cliente, consultor, admin, api
├─ components/     ui (shadcn), layout, auth, public, admin
├─ emails/         templates React Email
├─ lib/            utilitários puros (formatação, dinheiro, perfis, validações Zod)
├─ server/
│  ├─ auth/        Better Auth + requireRole()
│  ├─ actions/     Server Actions (camada fina)
│  ├─ services/    regras de negócio (testadas com bun test)
│  └─ db/          schema Drizzle, cliente, seed
├─ env.ts          validação das variáveis de ambiente
└─ proxy.ts        redireccionamento optimista por perfil
drizzle/           migrations SQL versionadas (0001 = exclusion constraint + índices trigram)
tests/             bun test
```

## Decisões técnicas (resumo)

- **Next.js 16 — `proxy.ts`**: o antigo `middleware.ts` foi renomeado para `proxy.ts` e corre em Node.js.
  É só a 1.ª camada (optimista, lê o cookie de cache da sessão); a autorização real é `requireRole()` no servidor.
- **Cache Components desligado**: usamos o modelo estático/ISR com `revalidate`, mais simples de explicar;
  as páginas públicas são HTML estático regenerado de hora a hora (rápido com Internet fraca).
- **Sobreposição de marcações garantida pela BD**: `EXCLUDE USING gist (consultant_id WITH =, tstzrange(inicio, fim) WITH &&)`;
  dois pedidos simultâneos nunca gravam o mesmo horário (testado com concorrência).
- **Numeração PROP-AAAA-NNNN** com contador anual (`INSERT … ON CONFLICT DO UPDATE`): reinicia por ano,
  sem duplicados nem buracos (a sequência PostgreSQL não reinicia sozinha).
- **Dinheiro em cêntimos (BigInt)** e `numeric(14,2)` na BD: sem erros de vírgula flutuante.
- **Datas** em `timestamptz` (UTC) e apresentadas em `Africa/Luanda`.
- **Rate limit em BD** (Better Auth + formulário de contacto), porque em serverless a memória não é partilhada.
- **CSP sem nonce**: um nonce obrigaria a renderizar todas as páginas por pedido, perdendo o estático/ISR.
- **Formulários shadcn**: o estilo actual (radix-nova) usa os componentes `Field` + `Controller` do react-hook-form
  (o antigo componente `Form` deixou de existir).

## Fora do MVP (desactivado por agora)

Para a aplicação funcionar só com o PostgreSQL, ficaram de fora:

- **E-mail** (Resend/SMTP): não há verificação do endereço no registo — a conta fica activa de imediato;
  a recuperação de palavra-passe é feita pelo administrador (gestão de utilizadores, Iteração 2);
  os avisos (novo contacto, marcações, propostas) são **notificações internas** com o sino.
- **Upload de documentos** (S3/R2): a secção Documentos não aparece. As tabelas `documents` e o enum de
  notificações mantêm-se no schema para reactivar a funcionalidade sem nova modelação.
