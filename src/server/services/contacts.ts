/**
 * Regras de negócio dos pedidos de contacto (RF01).
 */
import { count, desc, eq } from "drizzle-orm";
import { appBaseUrl, env } from "@/env";
import { ContactNotificationEmail } from "@/emails/contact-notification";
import { normalizePhone } from "@/lib/validations/common";
import type { ContactoInput } from "@/lib/validations/contact";
import type { DbOrTx } from "@/server/db/client";
import { contactRequests, notifications, user } from "@/server/db/schema";
import type { EstadoContacto } from "@/server/db/schema/enums";
import { sendEmail } from "@/server/email/send-email";

/** Grava o pedido, cria notificações internas para os admins e avisa por e-mail. */
export async function createContactRequest(database: DbOrTx, input: ContactoInput) {
  const pedido = await database.transaction(async (tx) => {
    const [criado] = await tx
      .insert(contactRequests)
      .values({
        nome: input.nome,
        email: input.email.toLowerCase(),
        telefone: input.telefone ? normalizePhone(input.telefone) : null,
        mensagem: input.mensagem,
      })
      .returning();
    if (!criado) throw new Error("Falha ao gravar o pedido de contacto.");

    const admins = await tx.select({ id: user.id }).from(user).where(eq(user.role, "admin"));
    if (admins.length > 0) {
      await tx.insert(notifications).values(
        admins.map((a) => ({
          userId: a.id,
          tipo: "sistema" as const,
          titulo: `Novo pedido de contacto de ${criado.nome}`,
          link: "/admin/contactos",
        })),
      );
    }
    return criado;
  });

  // O e-mail é enviado depois do commit: uma falha no envio não perde o pedido.
  await sendEmail({
    to: env.ADMIN_NOTIFY_EMAIL,
    subject: `Novo pedido de contacto — ${pedido.nome}`,
    react: ContactNotificationEmail({
      nome: pedido.nome,
      email: pedido.email,
      telefone: pedido.telefone,
      mensagem: pedido.mensagem,
      url: `${appBaseUrl}/admin/contactos`,
    }),
  });

  return pedido;
}

export const CONTACTOS_POR_PAGINA = 20;

/** Lista paginada no servidor (mais recentes primeiro), com filtro opcional por estado. */
export async function listContactRequests(database: DbOrTx, opts: { page: number; estado?: EstadoContacto }) {
  const where = opts.estado ? eq(contactRequests.estado, opts.estado) : undefined;
  const page = Math.max(1, opts.page);

  const [rows, [totalRow]] = await Promise.all([
    database
      .select()
      .from(contactRequests)
      .where(where)
      .orderBy(desc(contactRequests.criadoEm))
      .limit(CONTACTOS_POR_PAGINA)
      .offset((page - 1) * CONTACTOS_POR_PAGINA),
    database.select({ total: count() }).from(contactRequests).where(where),
  ]);

  const total = totalRow?.total ?? 0;
  return { rows, total, page, pageCount: Math.max(1, Math.ceil(total / CONTACTOS_POR_PAGINA)) };
}

export async function updateContactRequestStatus(database: DbOrTx, id: string, estado: EstadoContacto) {
  const [row] = await database
    .update(contactRequests)
    .set({ estado })
    .where(eq(contactRequests.id, id))
    .returning({ id: contactRequests.id });
  return row ?? null;
}
