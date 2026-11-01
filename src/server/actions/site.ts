"use server";

/**
 * Server Actions da gestão do site (só administrador): textos por secção, imagens e equipa.
 * Depois de cada alteração limpa-se a cache do conteúdo e as páginas públicas
 * (estão em ISR), para a mudança aparecer logo no site.
 */
import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { fail } from "@/lib/action-result";
import { conteudoSiteSchema, perfilPublicoSchema, SECOES_SITE, type SecaoSite } from "@/lib/validations/site-content";
import { requireRole } from "@/server/auth/session";
import { db } from "@/server/db/client";
import { TAG_CONTEUDO_SITE } from "@/server/site";
import {
  apagarImagem,
  atualizarPerfilPublico,
  guardarImagem,
  guardarSecaoSite,
  IMAGEM_MAX_BYTES,
} from "@/server/services/site-content";
import { runAction } from "./run";

function publicarAlteracoes() {
  updateTag(TAG_CONTEUDO_SITE);
  revalidatePath("/", "layout");
  revalidatePath("/admin/site");
}

// Uma secção de cada vez: { secao: "contactos", valor: {...} }, validado com o schema dessa secção
// (os erros ficam com o caminho "valor.<campo>" para o formulário os mostrar junto ao campo).
const secaoSchema = z
  .object({ secao: z.enum(SECOES_SITE as [SecaoSite, ...SecaoSite[]]), valor: z.unknown() })
  .transform((d, ctx) => {
    const r = conteudoSiteSchema.shape[d.secao].safeParse(d.valor);
    if (!r.success) {
      for (const issue of r.error.issues) ctx.addIssue({ ...issue, path: ["valor", ...issue.path] } as never);
      return z.NEVER;
    }
    return { secao: d.secao, valor: r.data };
  });

export async function guardarSecaoSiteAction(input: unknown) {
  await requireRole("admin");
  return runAction(
    secaoSchema,
    input,
    async ({ secao, valor }) => {
      await guardarSecaoSite(db, secao, valor as never);
      publicarAlteracoes();
    },
    "Alterações publicadas no site.",
  );
}

export async function enviarImagemAction(formData: FormData) {
  await requireRole("admin");
  const ficheiro = formData.get("ficheiro");
  if (!(ficheiro instanceof File)) return fail("Escolha uma imagem.");
  if (ficheiro.size > IMAGEM_MAX_BYTES) return fail("A imagem não pode ter mais de 4 MB.");
  return runAction(
    z.any(),
    null,
    async () => {
      const img = await guardarImagem(db, { nome: ficheiro.name, bytes: Buffer.from(await ficheiro.arrayBuffer()) });
      revalidatePath("/admin/site");
      return img;
    },
    "Imagem adicionada.",
  );
}

export async function apagarImagemAction(input: unknown) {
  await requireRole("admin");
  return runAction(
    z.object({ id: z.uuid() }),
    input,
    async ({ id }) => {
      await apagarImagem(db, id);
      revalidatePath("/admin/site");
    },
    "Imagem apagada.",
  );
}

export async function atualizarPerfilPublicoAction(input: unknown) {
  await requireRole("admin");
  return runAction(
    z.object({ consultantId: z.uuid(), dados: perfilPublicoSchema }),
    input,
    async ({ consultantId, dados }) => {
      await atualizarPerfilPublico(db, consultantId, dados);
      publicarAlteracoes();
    },
    "Perfil público actualizado.",
  );
}
