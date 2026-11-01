/**
 * Imagem editável do site: usa a imagem escolhida pelo administrador (biblioteca em /admin/site)
 * ou, se não houver, a imagem de origem em /public. As dimensões vêm da BD para o next/image
 * reservar o espaço certo (sem saltos de layout).
 */
import Image from "next/image";
import type { ComponentProps } from "react";
import { mediaUrl } from "@/lib/validations/site-content";

export type Dimensoes = Record<string, { largura: number; altura: number }>;

export function SiteImage({
  imagemId: id,
  dimensoes,
  origem,
  alt,
  ...props
}: {
  imagemId: string | null | undefined;
  dimensoes: Dimensoes;
  /** Imagem a usar quando o administrador não escolheu nenhuma. */
  origem: { src: string; width: number; height: number };
} & Omit<ComponentProps<typeof Image>, "src" | "width" | "height">) {
  const d = id ? dimensoes[id] : undefined;
  if (id && d) return <Image {...props} alt={alt} src={mediaUrl(id)} width={d.largura} height={d.altura} />;
  return <Image {...props} alt={alt} src={origem.src} width={origem.width} height={origem.height} />;
}

/** URL de uma imagem de fundo (null quando não há imagem escolhida). */
export function fundoUrl(id: string | null | undefined, dimensoes: Dimensoes): string | null {
  return id && dimensoes[id] ? mediaUrl(id) : null;
}
