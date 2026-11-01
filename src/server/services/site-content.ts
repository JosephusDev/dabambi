/**
 * Conteúdo editável do site: textos por secção (site_settings), biblioteca de imagens (media)
 * e perfil público dos consultores (página "Equipa").
 *
 * Regras:
 * - Cada secção guardada é fundida com o conteúdo de origem e validada; se um registo antigo
 *   deixar de ser válido (ex.: campo novo obrigatório), usa-se o conteúdo de origem — o site
 *   nunca fica partido por causa de dados editados.
 * - As imagens são normalizadas no envio (rotação EXIF, máx. 1920 px, WebP) — o tipo real é
 *   lido pelo sharp e não pelo nome/MIME enviado pelo browser.
 * - Uma imagem em uso não pode ser apagada (o site ficaria com imagens partidas).
 */
import { asc, desc, eq, inArray } from "drizzle-orm";
import type { Metadata as SharpMetadata } from "sharp";
import {
  CONTEUDO_PADRAO,
  type ConteudoSite,
  conteudoSiteSchema,
  SECOES_SITE,
  type SecaoSite,
} from "@/lib/validations/site-content";
import type { DbOrTx } from "@/server/db/client";
import { consultants, media, siteSettings, user } from "@/server/db/schema";
import { BusinessError } from "./errors";

// ───────────────────────── Textos ─────────────────────────

export async function lerConteudoSite(database: DbOrTx): Promise<ConteudoSite> {
  const linhas = await database.select({ chave: siteSettings.chave, valor: siteSettings.valor }).from(siteSettings);
  const guardado = new Map(linhas.map((l) => [l.chave, l.valor]));

  const conteudo = { ...CONTEUDO_PADRAO };
  for (const secao of SECOES_SITE) {
    const valor = guardado.get(secao);
    if (!valor || typeof valor !== "object") continue;
    const schema = conteudoSiteSchema.shape[secao];
    const r = schema.safeParse({ ...CONTEUDO_PADRAO[secao], ...valor });
    if (r.success) (conteudo as Record<SecaoSite, unknown>)[secao] = r.data;
    else console.warn(`[site] secção "${secao}" inválida na BD — a usar o conteúdo de origem.`);
  }
  return conteudo;
}

/** Guarda uma secção (o valor já vem validado pela Server Action). */
export async function guardarSecaoSite<S extends SecaoSite>(database: DbOrTx, secao: S, valor: ConteudoSite[S]) {
  await database
    .insert(siteSettings)
    .values({ chave: secao, valor })
    .onConflictDoUpdate({ target: siteSettings.chave, set: { valor, atualizadoEm: new Date() } });
}

/** Ids das imagens usadas nos textos do site. */
export function imagensUsadas(c: ConteudoSite): string[] {
  const ids = [
    c.inicio.imagemBanner,
    c.inicio.fundoBanner,
    c.sobre.imagem,
    ...c.academia.imagens,
    c.aparencia.fundoCabecalhos,
  ];
  return ids.filter((x): x is string => typeof x === "string");
}

// ───────────────────────── Imagens ─────────────────────────

/** Limite do ficheiro enviado (o pedido à Vercel não pode passar de 4,5 MB). */
export const IMAGEM_MAX_BYTES = 4 * 1024 * 1024;
const FORMATOS_ACEITES = new Set(["jpeg", "png", "webp"]);
const LADO_MAX = 1920;

export async function guardarImagem(database: DbOrTx, input: { nome: string; bytes: Buffer }) {
  if (input.bytes.length === 0) throw new BusinessError("O ficheiro está vazio.");
  if (input.bytes.length > IMAGEM_MAX_BYTES) throw new BusinessError("A imagem não pode ter mais de 4 MB.");

  // Importado só aqui: as páginas e os PDF que usam este módulo não precisam de carregar o sharp.
  const { default: sharp } = await import("sharp");
  let meta: SharpMetadata;
  try {
    meta = await sharp(input.bytes).metadata();
  } catch {
    throw new BusinessError("O ficheiro não é uma imagem válida.");
  }
  if (!meta.format || !FORMATOS_ACEITES.has(meta.format)) {
    throw new BusinessError("Formato não suportado. Use JPG, PNG ou WebP.");
  }

  const { data, info } = await sharp(input.bytes)
    .rotate() // aplica a orientação EXIF das fotografias de telemóvel
    .resize({ width: LADO_MAX, height: LADO_MAX, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 80 })
    .toBuffer({ resolveWithObject: true });

  const nome =
    input.nome
      .replace(/\.[^.]+$/, "")
      .trim()
      .slice(0, 120) || "imagem";
  const [row] = await database
    .insert(media)
    .values({ nome, mime: "image/webp", dados: data, largura: info.width, altura: info.height, tamanho: data.length })
    .returning({
      id: media.id,
      nome: media.nome,
      largura: media.largura,
      altura: media.altura,
      tamanho: media.tamanho,
    });
  return row!;
}

/** Lista sem os bytes (só metadados). */
export async function listarImagens(database: DbOrTx) {
  return database
    .select({
      id: media.id,
      nome: media.nome,
      largura: media.largura,
      altura: media.altura,
      tamanho: media.tamanho,
      criadoEm: media.criadoEm,
    })
    .from(media)
    .orderBy(desc(media.criadoEm));
}

export async function obterImagem(database: DbOrTx, id: string) {
  const [row] = await database
    .select({ mime: media.mime, dados: media.dados })
    .from(media)
    .where(eq(media.id, id))
    .limit(1);
  return row ?? null;
}

/** Dimensões das imagens indicadas (para o next/image reservar o espaço certo). */
export async function dimensoesImagens(database: DbOrTx, ids: string[]) {
  if (ids.length === 0) return {};
  const rows = await database
    .select({ id: media.id, largura: media.largura, altura: media.altura })
    .from(media)
    .where(inArray(media.id, ids));
  return Object.fromEntries(rows.map((r) => [r.id, { largura: r.largura, altura: r.altura }]));
}

export async function apagarImagem(database: DbOrTx, id: string) {
  const conteudo = await lerConteudoSite(database);
  if (imagensUsadas(conteudo).includes(id)) {
    throw new BusinessError("Esta imagem está a ser usada no site. Troque-a primeiro na secção onde aparece.");
  }
  const [foto] = await database
    .select({ id: consultants.id })
    .from(consultants)
    .where(eq(consultants.fotoKey, id))
    .limit(1);
  if (foto)
    throw new BusinessError("Esta imagem é a fotografia de um consultor. Troque-a primeiro no separador Equipa.");

  const apagadas = await database.delete(media).where(eq(media.id, id)).returning({ id: media.id });
  if (apagadas.length === 0) throw new BusinessError("A imagem já não existe.");
}

// ───────────────────────── Equipa ─────────────────────────

export async function listarEquipaAdmin(database: DbOrTx) {
  return database
    .select({
      id: consultants.id,
      nome: user.name,
      banido: user.banned,
      especialidade: consultants.especialidade,
      bio: consultants.bio,
      fotoId: consultants.fotoKey,
      mostrarNoSite: consultants.mostrarNoSite,
      ordem: consultants.ordem,
    })
    .from(consultants)
    .innerJoin(user, eq(user.id, consultants.userId))
    .orderBy(asc(consultants.ordem), asc(user.name))
    .then((rows) => rows.map(({ banido, ...r }) => ({ ...r, ativo: banido !== true })));
}

export async function atualizarPerfilPublico(
  database: DbOrTx,
  consultantId: string,
  dados: { especialidade: string; bio: string; fotoId: string | null; mostrarNoSite: boolean; ordem: number },
) {
  if (dados.fotoId) {
    const [existe] = await database.select({ id: media.id }).from(media).where(eq(media.id, dados.fotoId)).limit(1);
    if (!existe) throw new BusinessError("A fotografia escolhida já não existe.");
  }
  const r = await database
    .update(consultants)
    .set({
      especialidade: dados.especialidade,
      bio: dados.bio || null,
      fotoKey: dados.fotoId,
      mostrarNoSite: dados.mostrarNoSite,
      ordem: dados.ordem,
    })
    .where(eq(consultants.id, consultantId))
    .returning({ id: consultants.id });
  if (r.length === 0) throw new BusinessError("Consultor não encontrado.");
}
