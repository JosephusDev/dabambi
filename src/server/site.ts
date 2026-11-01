/**
 * Conteúdo do site para as páginas públicas, com cache.
 *
 * Porquê com cache: o cabeçalho e o rodapé aparecem em todas as páginas; sem cache cada
 * visita faria uma consulta à BD. A cache é limpa quando o administrador guarda alterações
 * (updateTag na Server Action) e, por segurança, expira de hora a hora.
 */
import "server-only";
import { unstable_cache } from "next/cache";
import { CONTEUDO_PADRAO } from "@/lib/validations/site-content";
import { db } from "@/server/db/client";
import { dimensoesImagens, imagensUsadas, lerConteudoSite } from "@/server/services/site-content";

export const TAG_CONTEUDO_SITE = "conteudo-site";

const lerComCache = unstable_cache(
  async () => {
    const conteudo = await lerConteudoSite(db);
    const dimensoes: Record<string, { largura: number; altura: number }> = await dimensoesImagens(
      db,
      imagensUsadas(conteudo),
    );
    return { ...conteudo, dimensoes };
  },
  ["conteudo-site-v1"],
  { tags: [TAG_CONTEUDO_SITE], revalidate: 3600 },
);

/**
 * Se a leitura falhar (BD indisponível, migration ainda por aplicar), o site continua a funcionar
 * com o conteúdo de origem em vez de dar erro em todas as páginas. Os erros não ficam em cache.
 */
export async function getConteudoSite() {
  try {
    return await lerComCache();
  } catch (error) {
    console.error("[site] não foi possível ler o conteúdo do site — a usar o de origem:", error);
    return { ...CONTEUDO_PADRAO, dimensoes: {} as Record<string, { largura: number; altura: number }> };
  }
}

export type ConteudoSiteComImagens = Awaited<ReturnType<typeof getConteudoSite>>;
