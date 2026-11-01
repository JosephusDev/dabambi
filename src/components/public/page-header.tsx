/**
 * Cabeçalho das páginas institucionais (mesma linguagem visual do hero da página inicial).
 * Se o administrador escolheu um papel de fundo (Gestão do site → Aparência), a imagem fica
 * por baixo de uma camada azul-escura para o texto manter o contraste (WCAG AA).
 */
import Image from "next/image";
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
    <section
      className={fundo ? "relative overflow-hidden border-b bg-navy text-white" : "relative overflow-hidden border-b"}
    >
      {fundo ? (
        <>
          <Image src={fundo} alt="" fill sizes="100vw" className="object-cover" />
          <div aria-hidden className="absolute inset-0 bg-navy/80" />
        </>
      ) : (
        <>
          <div
            aria-hidden
            className="absolute inset-0 bg-dots [mask-image:linear-gradient(to_bottom,black,transparent)]"
          />
          <div aria-hidden className="absolute -top-32 -right-24 size-96 rounded-full bg-primary/15 blur-3xl" />
        </>
      )}
      <div className="relative mx-auto max-w-7xl px-4 py-14 sm:py-20">
        {eyebrow ? (
          <p
            className={
              fundo
                ? "text-sm font-semibold tracking-wide text-primary uppercase"
                : "text-sm font-semibold tracking-wide text-brand-blue uppercase"
            }
          >
            {eyebrow}
          </p>
        ) : null}
        <h1 className="mt-2 text-4xl font-extrabold tracking-tight text-balance sm:text-5xl">{title}</h1>
        {description ? (
          <p
            className={fundo ? "mt-4 max-w-2xl text-lg text-white/85" : "mt-4 max-w-2xl text-lg text-muted-foreground"}
          >
            {description}
          </p>
        ) : null}
      </div>
    </section>
  );
}
