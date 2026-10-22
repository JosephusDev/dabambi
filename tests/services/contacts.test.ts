/**
 * RF01: o formulário de contacto grava o pedido e notifica o administrador.
 * O e-mail vai para o Mailpit (SMTP local do Docker).
 */
import { beforeEach, describe, expect, test } from "bun:test";
import { eq } from "drizzle-orm";
import { contactRequests, notifications } from "@/server/db/schema";
import { createContactRequest, listContactRequests, updateContactRequestStatus } from "@/server/services/contacts";
import { createUser, db, resetDb } from "../helpers/db";

describe("pedidos de contacto", () => {
  beforeEach(resetDb);

  test("grava o pedido normalizado e cria notificação para cada admin", async () => {
    const adminId = await createUser("admin", "Admin Teste");
    await createUser("cliente");

    const pedido = await createContactRequest(db, {
      nome: "Lourenço Ndongala",
      email: "Lourenco@Exemplo.test",
      telefone: "923 111 222",
      mensagem: "Quero legalizar uma cantina.",
      consentimento: true,
    });

    expect(pedido.estado).toBe("novo");
    expect(pedido.email).toBe("lourenco@exemplo.test");
    expect(pedido.telefone).toBe("+244923111222");

    const avisos = await db.select().from(notifications);
    expect(avisos).toHaveLength(1);
    expect(avisos[0]?.userId).toBe(adminId);
    expect(avisos[0]?.link).toBe("/admin/contactos");
  });

  test("lista com paginação e filtro por estado, e muda o estado", async () => {
    for (let i = 0; i < 3; i++) {
      await createContactRequest(db, {
        nome: `Pessoa ${i}`,
        email: `p${i}@exemplo.test`,
        mensagem: "Mensagem de teste suficiente.",
        consentimento: true,
      });
    }
    const [primeiro] = await db.select().from(contactRequests).limit(1);
    await updateContactRequestStatus(db, (primeiro as { id: string }).id, "respondido");

    const todos = await listContactRequests(db, { page: 1 });
    expect(todos.total).toBe(3);
    const respondidos = await listContactRequests(db, { page: 1, estado: "respondido" });
    expect(respondidos.rows).toHaveLength(1);

    const [actualizado] = await db
      .select()
      .from(contactRequests)
      .where(eq(contactRequests.id, (primeiro as { id: string }).id));
    expect(actualizado?.estado).toBe("respondido");
  });
});
