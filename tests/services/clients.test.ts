/**
 * CT02 (serviço): pesquisa de clientes no servidor por nome, e-mail, telefone, NIF e empresa.
 */
import { beforeEach, describe, expect, test } from "bun:test";
import { randomUUID } from "node:crypto";
import { clients, user } from "@/server/db/schema";
import { getClientDetail, listClients, updateClientProfile } from "@/server/services/clients";
import { isBusinessError } from "@/server/services/errors";
import { db, resetDb } from "../helpers/db";

async function novoCliente(nome: string, extra: { phone?: string; nif?: string; empresa?: string } = {}) {
  const id = randomUUID();
  await db.insert(user).values({
    id,
    name: nome,
    email: `${nome.split(" ")[0]?.toLowerCase()}@exemplo.test`,
    role: "cliente",
    phone: extra.phone ?? null,
  });
  const [c] = await db
    .insert(clients)
    .values({
      userId: id,
      consentimentoEm: new Date(),
      nif: extra.nif ?? null,
      nomeEmpresa: extra.empresa ?? null,
      tipo: extra.empresa ? "empresa" : "particular",
    })
    .returning({ id: clients.id });
  return c?.id ?? "";
}

describe("clientes", () => {
  beforeEach(async () => {
    await resetDb();
    await novoCliente("Afonso Nsimba", { phone: "+244923456789", nif: "5417001234", empresa: "Comercial Kimpa Vita" });
    await novoCliente("Rosa Fernandes", { phone: "+244924000000" });
    await novoCliente("Ana Ngunga", { nif: "006123456UE041" });
  });

  test("sem pesquisa lista todos, mais recentes primeiro", async () => {
    const r = await listClients(db, { page: 1 });
    expect(r.total).toBe(3);
    expect(r.rows[0]?.nome).toBe("Ana Ngunga");
    expect(r.rows.every((x) => x.activo)).toBe(true);
  });

  test.each([
    ["nome (sem distinguir maiúsculas)", "nsimba", "Afonso Nsimba"],
    ["e-mail", "rosa@", "Rosa Fernandes"],
    ["telefone com espaços", "923 456", "Afonso Nsimba"],
    ["NIF", "UE041", "Ana Ngunga"],
    ["empresa", "kimpa", "Afonso Nsimba"],
  ])("pesquisa por %s", async (_, termo, esperado) => {
    const r = await listClients(db, { page: 1, q: termo });
    expect(r.rows.map((x) => x.nome)).toEqual([esperado]);
  });

  test("ficha e edição; NIF duplicado é recusado", async () => {
    const { rows } = await listClients(db, { page: 1, q: "Rosa" });
    const id = rows[0]?.id ?? "";
    await updateClientProfile(db, id, {
      nome: "Rosa M. Fernandes",
      telefone: "924 111 222",
      tipo: "particular",
      endereco: "Uíge",
    });
    const ficha = await getClientDetail(db, id);
    expect(ficha?.ficha.nome).toBe("Rosa M. Fernandes");
    expect(ficha?.ficha.telefone).toBe("+244924111222");

    const erro = await updateClientProfile(db, id, {
      nome: "Rosa",
      telefone: "924111222",
      tipo: "particular",
      nif: "5417001234",
    }).then(
      () => null,
      (e: unknown) => e,
    );
    expect(isBusinessError(erro)).toBe(true);
  });
});
