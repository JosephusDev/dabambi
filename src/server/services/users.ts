/**
 * Gestão de utilizadores pelo administrador (RF13).
 *
 * As operações sobre contas (criar, mudar perfil, desactivar, redefinir palavra-passe) passam
 * pela API do plugin `admin` do Better Auth com os cabeçalhos da sessão do administrador:
 * o Better Auth volta a verificar a permissão (defesa em profundidade) e trata do hashing.
 */
import "server-only";
import { APIError } from "better-auth/api";
import { and, count, desc, eq, ilike, or, type SQL } from "drizzle-orm";
import type { Role } from "@/lib/roles";
import { normalizePhone } from "@/lib/validations/common";
import type { NovoClienteInput, NovoUtilizadorInput } from "@/lib/validations/management";
import { auth } from "@/server/auth/auth";
import type { Database } from "@/server/db/client";
import { clients, consultants, user } from "@/server/db/schema";
import { isNifTaken } from "./clients";
import { BusinessError } from "./errors";

export const UTILIZADORES_POR_PAGINA = 20;

/** Converte erros da API do Better Auth em mensagens de negócio. */
function mapAuthError(error: unknown): never {
  if (error instanceof APIError) {
    const code = (error.body as { code?: string } | undefined)?.code ?? "";
    if (code.includes("USER_ALREADY_EXISTS")) throw new BusinessError("Já existe uma conta com este e-mail.");
    if (code.includes("PASSWORD_TOO")) throw new BusinessError("A palavra-passe não cumpre os requisitos.");
    if (error.status === "FORBIDDEN") throw new BusinessError("Sem permissão para esta operação.");
  }
  throw error;
}

export async function listUsers(database: Database, opts: { q?: string; perfil?: Role; page: number }) {
  const page = Math.max(1, opts.page);
  const filtros: SQL[] = [];
  if (opts.perfil) filtros.push(eq(user.role, opts.perfil));
  const termo = opts.q?.trim();
  if (termo) {
    const pesquisa = or(ilike(user.name, `%${termo}%`), ilike(user.email, `%${termo}%`));
    if (pesquisa) filtros.push(pesquisa);
  }
  const where = filtros.length ? and(...filtros) : undefined;

  const [rows, [totalRow]] = await Promise.all([
    database
      .select({
        id: user.id,
        nome: user.name,
        email: user.email,
        telefone: user.phone,
        perfil: user.role,
        banido: user.banned,
        criadoEm: user.createdAt,
      })
      .from(user)
      .where(where)
      .orderBy(desc(user.createdAt))
      .limit(UTILIZADORES_POR_PAGINA)
      .offset((page - 1) * UTILIZADORES_POR_PAGINA),
    database.select({ total: count() }).from(user).where(where),
  ]);
  const total = totalRow?.total ?? 0;
  return { rows, total, page, pageCount: Math.max(1, Math.ceil(total / UTILIZADORES_POR_PAGINA)) };
}

async function createAuthUser(
  headers: Headers,
  dados: { email: string; password: string; name: string; role: Role; phone: string | null },
) {
  try {
    const { user: criado } = await auth.api.createUser({
      headers,
      body: {
        email: dados.email,
        password: dados.password,
        name: dados.name,
        role: dados.role,
        // Sem envio de e-mails no MVP: contas criadas pela administração ficam já verificadas.
        data: { phone: dados.phone, emailVerified: true },
      },
    });
    return criado.id;
  } catch (error) {
    mapAuthError(error);
  }
}

/** Remove a conta recém-criada se a ficha associada falhar (evita contas órfãs). */
async function rollbackUser(headers: Headers, userId: string) {
  await auth.api.removeUser({ headers, body: { userId } }).catch(() => undefined);
}

/** Cliente criado pela administração (ex.: atendimento presencial), com consentimento registado. */
export async function createClientAccount(database: Database, headers: Headers, input: NovoClienteInput) {
  if (await isNifTaken(database, input.nif || undefined)) {
    throw new BusinessError("Já existe um cliente registado com este NIF.");
  }
  const userId = await createAuthUser(headers, {
    email: input.email,
    password: input.palavraPasse,
    name: input.nome,
    role: "cliente",
    phone: normalizePhone(input.telefone),
  });
  try {
    const [cliente] = await database
      .insert(clients)
      .values({
        userId,
        tipo: input.tipo,
        nomeEmpresa: input.tipo === "empresa" ? input.nomeEmpresa || null : null,
        nif: input.nif || null,
        endereco: input.endereco || null,
        provincia: input.provincia || "Uíge",
        consentimentoEm: new Date(),
      })
      .returning({ id: clients.id });
    if (!cliente) throw new Error("Falha ao criar a ficha do cliente.");
    return cliente.id;
  } catch (error) {
    await rollbackUser(headers, userId);
    throw error;
  }
}

/** Conta de equipa: administrador ou consultor (com perfil profissional). */
export async function createStaffAccount(database: Database, headers: Headers, input: NovoUtilizadorInput) {
  const userId = await createAuthUser(headers, {
    email: input.email,
    password: input.palavraPasse,
    name: input.nome,
    role: input.perfil,
    phone: input.telefone ? normalizePhone(input.telefone) : null,
  });
  if (input.perfil === "consultor") {
    try {
      await database.insert(consultants).values({ userId, especialidade: input.especialidade ?? "Consultoria" });
    } catch (error) {
      await rollbackUser(headers, userId);
      throw error;
    }
  }
  return userId;
}

/**
 * Altera o perfil. Garante que existe o registo associado (ficha de cliente ou de consultor).
 * Um administrador não pode alterar o próprio perfil (evita ficar sem nenhum admin por engano).
 */
export async function setUserRole(
  database: Database,
  headers: Headers,
  actorId: string,
  input: { userId: string; perfil: Role; consentimento?: boolean },
) {
  if (input.userId === actorId) throw new BusinessError("Não pode alterar o seu próprio perfil.");

  if (input.perfil === "cliente") {
    const [existe] = await database.select({ id: clients.id }).from(clients).where(eq(clients.userId, input.userId));
    if (!existe) {
      if (!input.consentimento) {
        throw new BusinessError(
          "Para passar a cliente, confirme que a pessoa deu consentimento ao tratamento dos dados.",
        );
      }
      await database.insert(clients).values({ userId: input.userId, consentimentoEm: new Date() });
    }
  }
  if (input.perfil === "consultor") {
    await database
      .insert(consultants)
      .values({ userId: input.userId, especialidade: "Por definir" })
      .onConflictDoNothing({ target: consultants.userId });
  }

  try {
    await auth.api.setRole({ headers, body: { userId: input.userId, role: input.perfil } });
  } catch (error) {
    mapAuthError(error);
  }
}

/** Activa ou desactiva a conta. Desactivar termina também as sessões abertas. */
export async function setUserActive(headers: Headers, actorId: string, userId: string, activo: boolean) {
  if (userId === actorId) throw new BusinessError("Não pode desactivar a sua própria conta.");
  try {
    if (activo) await auth.api.unbanUser({ headers, body: { userId } });
    else await auth.api.banUser({ headers, body: { userId, banReason: "Desactivada pela administração" } });
  } catch (error) {
    mapAuthError(error);
  }
}

/** Sem e-mail no MVP, a recuperação de palavra-passe é feita aqui pelo administrador. */
export async function resetUserPassword(headers: Headers, userId: string, novaPalavraPasse: string) {
  try {
    await auth.api.setUserPassword({ headers, body: { userId, newPassword: novaPalavraPasse } });
    await auth.api.revokeUserSessions({ headers, body: { userId } });
  } catch (error) {
    mapAuthError(error);
  }
}
