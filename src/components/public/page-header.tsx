/**
 * Cabeçalho das páginas institucionais: tipografia grande e cor sólida, com entrada animada.
 * Se o administrador escolheu um papel de fundo (Gestão do site → Imagens e fundos), a imagem
 * fica por baixo de uma camada azul-escura sólida para o texto manter o contraste (WCAG AA).
 */
import Image from "next/image";
import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";
import { getConteudoSite } from "@/server/site";
import { fundoUrl } from "./site-image";

export async function PageHeader({
  eyebrow,
  title,
  description,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
}) {
  const { aparencia, dimensoes } = await getConteudoSite();
  const fundo = fundoUrl(aparencia.fundoCabecalhos, dimensoes);

  return (
    <section className={cn("relative overflow-hidden border-b", fundo ? "bg-navy text-white" : "bg-muted/50")}>
      {fundo ? (
        <>
          <Image src={fundo} alt="" fill sizes="100vw" className="object-cover" />
          <div aria-hidden className="absolute inset-0 bg-navy/85" />
        </>
      ) : null}
      <div className="relative mx-auto max-w-7xl px-4 py-16 sm:py-24">
        {eyebrow ? (
          <p
            className={cn(
              "flex animate-entrar items-center gap-3 text-xs font-semibold tracking-[0.16em] uppercase sm:text-sm",
              fundo ? "text-primary" : "text-brand-blue",
            )}
          >
            <span aria-hidden className="h-0.5 w-8 bg-primary" />
            {eyebrow}
          </p>
        ) : null}
        <h1
          style={{ "--atraso": 1 } as CSSProperties}
          className="mt-4 max-w-4xl animate-entrar text-4xl font-extrabold tracking-tight text-balance sm:text-6xl"
        >
          {title}
        </h1>
        {description ? (
          <p
            style={{ "--atraso": 2 } as CSSProperties}
            className={cn("mt-5 max-w-2xl animate-entrar text-lg", fundo ? "text-white/85" : "text-muted-foreground")}
          >
            {description}
          </p>
        ) : null}
      </div>
    </section>
  );
}
