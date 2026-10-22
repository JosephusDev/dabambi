/**
 * Consultas públicas do site institucional: serviços activos e equipa.
 */
import { and, asc, eq } from "drizzle-orm";
import type { DbOrTx } from "@/server/db/client";
import { consultants, services, user } from "@/server/db/schema";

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
