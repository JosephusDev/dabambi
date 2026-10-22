/**
 * Utilitários de BD para os testes: limpar tabelas e criar dados mínimos.
 */
import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import { db } from "@/server/db/client";
import { clients, consultants, services, user } from "@/server/db/schema";

export { db };

/** Esvazia todas as tabelas da aplicação (mantém o registo das migrations). */
export async function resetDb() {
  const rows = await db.execute<{ tablename: string }>(
    sql`SELECT tablename FROM pg_tables WHERE schemaname = 'public'`,
  );
  const tabelas = rows.map((r) => `"${r.tablename}"`).join(", ");
  if (tabelas) await db.execute(sql.raw(`TRUNCATE ${tabelas} RESTART IDENTITY CASCADE`));
}

export async function createUser(role: "admin" | "consultor" | "cliente", name = `Utilizador ${role}`) {
  const id = randomUUID();
  await db.insert(user).values({ id, name, email: `${id}@teste.test`, emailVerified: true, role });
  return id;
}

/** Cria consultor + cliente + serviço de 60 minutos, prontos para marcações. */
export async function createSchedulingFixture() {
  const consultorUserId = await createUser("consultor", "Consultor Teste");
  const clienteUserId = await createUser("cliente", "Cliente Teste");

  const [consultor] = await db
    .insert(consultants)
    .values({ userId: consultorUserId, especialidade: "Testes" })
    .returning({ id: consultants.id });
  const [cliente] = await db
    .insert(clients)
    .values({ userId: clienteUserId, consentimentoEm: new Date() })
    .returning({ id: clients.id });
  const [servico] = await db
    .insert(services)
    .values({
      nome: "Serviço Teste",
      slug: `teste-${randomUUID()}`,
      descricao: "—",
      precoReferencia: "1000.00",
      duracaoMin: 60,
    })
    .returning({ id: services.id });

  if (!consultor || !cliente || !servico) throw new Error("Falha ao criar dados de teste");
  return { consultantId: consultor.id, clientId: cliente.id, serviceId: servico.id };
}
