/**
 * Catálogo: consultas públicas (serviços activos, equipa), agendamento e administração dos serviços.
 */
import { and, asc, eq, sql } from "drizzle-orm";
import type { ServicoInput } from "@/lib/validations/management";
import type { DbOrTx } from "@/server/db/client";
import { isUniqueViolation, PG_FOREIGN_KEY_VIOLATION, pgErrorCode } from "@/server/db/errors";
import { appointments, availabilities, consultants, services, user } from "@/server/db/schema";
import { BusinessError } from "./errors";

export async function listActiveServices(database: DbOrTx) {
  return database
    .select({
      id: services.id,
      nome: services.nome,
      slug: services.slug,
      descricao: services.descricao,
      precoReferencia: services.precoReferencia,
      duracaoMin: services.duracaoMin,
    })
    .from(services)
    .where(eq(services.ativo, true))
    .orderBy(asc(services.nome));
}

export async function getActiveServiceBySlug(database: DbOrTx, slug: string) {
  const [row] = await database
    .select()
    .from(services)
    .where(and(eq(services.slug, slug), eq(services.ativo, true)))
    .limit(1);
  return row ?? null;
}

/** Consultores com conta activa (os desactivados não aparecem no site). */
export async function listTeam(database: DbOrTx) {
  return database
    .select({
      id: consultants.id,
      nome: user.name,
      especialidade: consultants.especialidade,
      bio: consultants.bio,
    })
    .from(consultants)
    .innerJoin(user, eq(user.id, consultants.userId))
    .where(eq(user.banned, false))
    .orderBy(asc(user.name));
}

/**
 * Equipa da página pública: consultores com conta activa e marcados para aparecer no site,
 * pela ordem definida em Gestão do site → Equipa.
 */
export async function listPublicTeam(database: DbOrTx) {
  return database
    .select({
      id: consultants.id,
      nome: user.name,
      especialidade: consultants.especialidade,
      bio: consultants.bio,
      fotoId: consultants.fotoKey,
    })
    .from(consultants)
    .innerJoin(user, eq(user.id, consultants.userId))
    .where(and(eq(user.banned, false), eq(consultants.mostrarNoSite, true)))
    .orderBy(asc(consultants.ordem), asc(user.name));
}

// ───────────────────────── Agendamento ─────────────────────────

/** Consultores que podem receber marcações: conta activa e com disponibilidade definida. */
export async function listBookableConsultants(database: DbOrTx) {
  return database
    .selectDistinct({ id: consultants.id, nome: user.name, especialidade: consultants.especialidade })
    .from(consultants)
    .innerJoin(user, eq(user.id, consultants.userId))
    .innerJoin(availabilities, eq(availabilities.consultantId, consultants.id))
    .where(eq(user.banned, false))
    .orderBy(asc(user.name));
}

// ───────────────────────── Administração (RF04) ─────────────────────────

export async function listAllServices(database: DbOrTx) {
  return database
    .select({
      id: services.id,
      nome: services.nome,
      slug: services.slug,
      descricao: services.descricao,
      precoReferencia: services.precoReferencia,
      duracaoMin: services.duracaoMin,
      ativo: services.ativo,
      marcacoes:
        sql<number>`(select count(*) from ${appointments} where ${appointments.serviceId} = ${services.id})`.mapWith(
          Number,
        ),
    })
    .from(services)
    .orderBy(asc(services.nome));
}

function mapServiceError(error: unknown): never {
  if (isUniqueViolation(error)) throw new BusinessError("Já existe um serviço com este endereço (slug).");
  throw error;
}

export async function createService(database: DbOrTx, input: ServicoInput) {
  try {
    const [row] = await database.insert(services).values(input).returning({ id: services.id });
    return row?.id ?? null;
  } catch (error) {
    mapServiceError(error);
  }
}

export async function updateService(database: DbOrTx, id: string, input: ServicoInput) {
  try {
    const [row] = await database.update(services).set(input).where(eq(services.id, id)).returning({ id: services.id });
    if (!row) throw new BusinessError("Serviço não encontrado.");
  } catch (error) {
    mapServiceError(error);
  }
}

/**
 * Elimina um serviço sem histórico. Se já tiver marcações ou propostas, a BD impede
 * (ON DELETE RESTRICT) e sugerimos desactivá-lo — o histórico nunca se perde.
 */
export async function deleteService(database: DbOrTx, id: string) {
  try {
    await database.delete(services).where(eq(services.id, id));
  } catch (error) {
    if (pgErrorCode(error) === PG_FOREIGN_KEY_VIOLATION) {
      throw new BusinessError("Este serviço tem histórico (marcações ou propostas). Desactive-o em vez de o eliminar.");
    }
    throw error;
  }
}

/** consultantId do utilizador (ou null). */
export async function consultantIdOfUser(database: DbOrTx, userId: string) {
  const [row] = await database
    .select({ id: consultants.id })
    .from(consultants)
    .where(eq(consultants.userId, userId))
    .limit(1);
  return row?.id ?? null;
}
