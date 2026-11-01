/**
 * Cabeçalho das páginas institucionais: título grande que sobe palavra a palavra, sobre o papel
 * do site. Se o administrador escolheu um papel de fundo (Gestão do site → Imagens e fundos),
 * a imagem fica por baixo de uma camada azul-noite sólida (contraste WCAG AA).
 */
import Image from "next/image";
import { type CSSProperties, Fragment } from "react";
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
  const palavras = title.split(/\s+/).filter(Boolean);

  return (
    <section className={cn("relative overflow-hidden", fundo ? "bg-noite text-white" : "border-b border-linha")}>
      {fundo ? (
        <>
          <Image src={fundo} alt="" fill sizes="100vw" className="object-cover" />
          <div aria-hidden className="absolute inset-0 bg-noite/85" />
        </>
      ) : null}
      <div className="relative contentor pt-[clamp(2.5rem,1.5rem+5vw,6.5rem)] pb-[clamp(3rem,2rem+4vw,6rem)]">
        {eyebrow ? (
          <p className={cn("flex animate-entrar items-center gap-3 texto-etiqueta", fundo ? "text-ouro" : "text-azul")}>
            <span aria-hidden className="h-0.5 w-8 rounded-full bg-ouro" />
            {eyebrow}
          </p>
        ) : null}
        <h1 className="mt-6 max-w-5xl texto-display text-balance">
          {palavras.map((p, i) => (
            <Fragment key={i}>
              <span className="inline-block overflow-hidden pb-[0.08em] align-bottom">
                <span className="animate-palavra" style={{ "--atraso": i } as CSSProperties}>
                  {p}
                </span>
              </span>
              {i < palavras.length - 1 ? " " : null}
            </Fragment>
          ))}
        </h1>
        {description ? (
          <p
            style={{ "--atraso": palavras.length + 1 } as CSSProperties}
            className={cn("mt-6 max-w-2xl animate-entrar texto-lead", fundo ? "text-white/80" : "text-tinta-suave")}
          >
            {description}
          </p>
        ) : null}
      </div>
    </section>
  );
}
