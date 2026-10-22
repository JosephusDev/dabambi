"use server";

/**
 * Server Actions dos pedidos de contacto.
 * Camada fina: rate limit/sessão → validação Zod → serviço.
 */
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";
import { type ActionResult, fail, ok, zodFail } from "@/lib/action-result";
import { contactoSchema } from "@/lib/validations/contact";
import { requireRole } from "@/server/auth/session";
import { db } from "@/server/db/client";
import { estadoContactoEnum } from "@/server/db/schema";
import { createContactRequest, updateContactRequestStatus } from "@/server/services/contacts";
import { consumeRateLimit, hashClientIp, ipFromHeaders } from "@/server/services/rate-limit";

/** Público: envio do formulário de contacto (máx. 5 pedidos por hora por visitante). */
export async function submitContactAction(input: unknown): Promise<ActionResult> {
  const parsed = contactoSchema.safeParse(input);
  if (!parsed.success) return zodFail(parsed.error);

  // Honeypot preenchido = robô. Responde "sucesso" para não lhe dar pistas.
  if (parsed.data.website) return ok(undefined);

  const ip = ipFromHeaders(await headers());
  const limite = await consumeRateLimit(db, `contacto:${hashClientIp(ip)}`, 5, 60 * 60);
  if (!limite.allowed) {
    return fail("Recebemos vários pedidos seus. Aguarde um pouco antes de enviar outro.");
  }

  await createContactRequest(db, parsed.data);
  return ok(undefined, "Mensagem enviada. Entraremos em contacto brevemente.");
}

const updateSchema = z.object({ id: z.uuid(), estado: z.enum(estadoContactoEnum.enumValues) });

/** Admin: muda o estado de um pedido de contacto. */
export async function updateContactStatusAction(input: unknown): Promise<ActionResult> {
  await requireRole("admin");
  const parsed = updateSchema.safeParse(input);
  if (!parsed.success) return zodFail(parsed.error);

  const row = await updateContactRequestStatus(db, parsed.data.id, parsed.data.estado);
  if (!row) return fail("Pedido de contacto não encontrado.");
  revalidatePath("/admin/contactos");
  return ok(undefined, "Estado actualizado.");
}
