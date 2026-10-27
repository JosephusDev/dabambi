"use server";

/**
 * Server Actions de gestão: clientes, utilizadores, serviços e perfil do cliente.
 * Ordem em cada acção: 1) sessão e perfil  2) validação Zod  3) serviço de negócio.
 */
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";
import {
  alterarPerfilSchema,
  fichaClienteSchema,
  novoClienteSchema,
  novoUtilizadorSchema,
  redefinirPalavraPasseAdminSchema,
  servicoSchema,
} from "@/lib/validations/management";
import { requireClient, requireRole } from "@/server/auth/session";
import { db } from "@/server/db/client";
import { createService, deleteService, updateService } from "@/server/services/catalog";
import { updateClientProfile } from "@/server/services/clients";
import {
  createClientAccount,
  createStaffAccount,
  resetUserPassword,
  setUserActive,
  setUserRole,
} from "@/server/services/users";
import { runAction } from "./run";

// ───────────────────────── Clientes ─────────────────────────

export async function createClientAction(input: unknown) {
  await requireRole("admin");
  const h = await headers();
  return runAction(
    novoClienteSchema,
    input,
    async (d) => {
      const id = await createClientAccount(db, h, d);
      revalidatePath("/admin/clientes");
      return { id };
    },
    "Cliente criado.",
  );
}

const editarClienteSchema = z.object({ clientId: z.uuid(), dados: fichaClienteSchema });

export async function updateClientAction(input: unknown) {
  await requireRole("admin");
  return runAction(
    editarClienteSchema,
    input,
    async ({ clientId, dados }) => {
      await updateClientProfile(db, clientId, dados);
      revalidatePath(`/admin/clientes/${clientId}`);
      revalidatePath("/admin/clientes");
    },
    "Ficha actualizada.",
  );
}

/** O próprio cliente actualiza o seu perfil — o clientId vem da sessão, nunca do formulário. */
export async function updateMyProfileAction(input: unknown) {
  const ctx = await requireClient();
  return runAction(
    fichaClienteSchema,
    input,
    async (dados) => {
      await updateClientProfile(db, ctx.clientId, dados);
      revalidatePath("/cliente/perfil");
      revalidatePath("/cliente");
    },
    "Perfil actualizado.",
  );
}

// ───────────────────────── Utilizadores (RF13) ─────────────────────────

export async function createStaffAction(input: unknown) {
  await requireRole("admin");
  const h = await headers();
  return runAction(
    novoUtilizadorSchema,
    input,
    async (d) => {
      await createStaffAccount(db, h, d);
      revalidatePath("/admin/utilizadores");
    },
    "Conta criada.",
  );
}

export async function setRoleAction(input: unknown) {
  const ctx = await requireRole("admin");
  const h = await headers();
  return runAction(
    alterarPerfilSchema,
    input,
    async (d) => {
      await setUserRole(db, h, ctx.userId, { userId: d.userId, perfil: d.perfil, consentimento: d.consentimento });
      revalidatePath("/admin/utilizadores");
    },
    "Perfil alterado.",
  );
}

const activoSchema = z.object({ userId: z.string().min(1), activo: z.boolean() });

export async function setActiveAction(input: unknown) {
  const ctx = await requireRole("admin");
  const h = await headers();
  return runAction(activoSchema, input, async ({ userId, activo }) => {
    await setUserActive(h, ctx.userId, userId, activo);
    revalidatePath("/admin/utilizadores");
    revalidatePath("/admin/clientes");
    return { activo };
  });
}

export async function resetPasswordAction(input: unknown) {
  await requireRole("admin");
  const h = await headers();
  return runAction(
    redefinirPalavraPasseAdminSchema,
    input,
    ({ userId, palavraPasse }) => resetUserPassword(h, userId, palavraPasse),
    "Palavra-passe redefinida. As sessões abertas foram terminadas.",
  );
}

// ───────────────────────── Serviços (RF04) ─────────────────────────

/** As páginas públicas são estáticas (ISR): ao mudar um serviço, regeneram-se de imediato. */
function revalidarServicos() {
  revalidatePath("/admin/servicos");
  revalidatePath("/");
  revalidatePath("/servicos");
  revalidatePath("/servicos/[slug]", "page");
  revalidatePath("/sitemap.xml");
}

export async function createServiceAction(input: unknown) {
  await requireRole("admin");
  return runAction(
    servicoSchema,
    input,
    async (d) => {
      await createService(db, d);
      revalidarServicos();
    },
    "Serviço criado.",
  );
}

const editarServicoSchema = z.object({ id: z.uuid(), dados: servicoSchema });

export async function updateServiceAction(input: unknown) {
  await requireRole("admin");
  return runAction(
    editarServicoSchema,
    input,
    async ({ id, dados }) => {
      await updateService(db, id, dados);
      revalidarServicos();
    },
    "Serviço actualizado.",
  );
}

export async function deleteServiceAction(input: unknown) {
  await requireRole("admin");
  return runAction(
    z.object({ id: z.uuid() }),
    input,
    async ({ id }) => {
      await deleteService(db, id);
      revalidarServicos();
    },
    "Serviço eliminado.",
  );
}
