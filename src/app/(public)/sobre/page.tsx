import { Check } from "lucide-react";
import type { Metadata } from "next";
import { PageHeader } from "@/components/public/page-header";
import { SiteImage } from "@/components/public/site-image";
import { getConteudoSite } from "@/server/site";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Sobre nós",
  description: "Conheça a Dabambi Consultoria Empresarial: missão, visão e valores de uma consultoria do Uíge.",
};

export default async function SobrePage() {
  const { sobre, dimensoes } = await getConteudoSite();

  return (
    <>
      <PageHeader eyebrow="Sobre nós" title={sobre.titulo} description={sobre.descricao} />

      <section className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 lg:grid-cols-2">
        <div data-surgir="esquerda" className="overflow-hidden rounded-3xl">
          <SiteImage
            imagemId={sobre.imagem}
            dimensoes={dimensoes}
            origem={{ src: "/images/folheto-servicos.jpg", width: 1080, height: 720 }}
            alt="Imagem institucional da Dabambi Consultoria."
            sizes="(min-width: 1024px) 600px, 100vw"
            className="h-auto w-full"
          />
        </div>
        <div data-surgir="direita" className="space-y-8">
          <div>
            <h2 className="text-2xl font-bold">Missão</h2>
            <p className="mt-2 whitespace-pre-line text-muted-foreground">{sobre.missao}</p>
          </div>
          <div>
            <h2 className="text-2xl font-bold">Visão</h2>
            <p className="mt-2 whitespace-pre-line text-muted-foreground">{sobre.visao}</p>
          </div>
          {sobre.destaques.length > 0 ? (
            <ul className="grid gap-2 text-sm sm:grid-cols-2">
              {sobre.destaques.map((t) => (
                <li key={t} className="flex items-center gap-2">
                  <Check className="size-4 text-brand-blue" aria-hidden /> {t}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </section>

      <section aria-labelledby="valores" className="bg-muted/40">
        <div className="mx-auto max-w-7xl px-4 py-16">
          <h2 id="valores" className="text-3xl font-bold tracking-tight">
            Os nossos valores
          </h2>
          <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {sobre.valores.map((v, i) => (
              <li
                key={v.titulo}
                data-surgir
                style={{ "--atraso": i } as React.CSSProperties}
                className="rounded-3xl border bg-card p-6 transition-[translate,border-color] duration-300 hover:-translate-y-1 hover:border-foreground/30"
              >
                <span className="text-sm font-bold text-primary-foreground">
                  <span className="inline-flex size-8 items-center justify-center rounded-full bg-primary">
                    {i + 1}
                  </span>
                </span>
                <h3 className="mt-4 font-semibold">{v.titulo}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{v.texto}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
