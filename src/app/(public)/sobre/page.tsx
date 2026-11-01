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

      <section className="contentor grid items-center gap-[clamp(2.5rem,2rem+3vw,5rem)] secao lg:grid-cols-2">
        <div data-surgir="cortina" className="overflow-hidden rounded-[2rem] bg-azul">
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
            <h2 className="texto-subtitulo">Missão</h2>
            <p className="mt-3 texto-lead whitespace-pre-line text-tinta-suave">{sobre.missao}</p>
          </div>
          <div>
            <h2 className="texto-subtitulo">Visão</h2>
            <p className="mt-3 texto-lead whitespace-pre-line text-tinta-suave">{sobre.visao}</p>
          </div>
          {sobre.destaques.length > 0 ? (
            <ul className="grid gap-2 text-sm sm:grid-cols-2">
              {sobre.destaques.map((t) => (
                <li key={t} className="flex items-center gap-2">
                  <Check className="size-4 text-azul" aria-hidden /> {t}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </section>

      <section aria-labelledby="valores" className="bg-papel-2 secao">
        <div className="contentor">
          <h2 id="valores" data-surgir className="texto-titulo">
            Os nossos valores
          </h2>
          <ul className="mt-[clamp(2.5rem,2rem+3vw,4rem)] grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {sobre.valores.map((v, i) => (
              <li
                key={v.titulo}
                data-surgir
                style={{ "--atraso": i } as React.CSSProperties}
                className="group flex min-h-64 flex-col rounded-[2rem] border border-linha bg-card p-7 transition-colors duration-500 hover:border-azul hover:bg-azul hover:text-white"
              >
                <span className="font-[family-name:var(--font-display)] text-5xl font-bold text-ouro">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3 className="mt-auto pt-8 texto-subtitulo">{v.titulo}</h3>
                <p className="mt-2 text-sm text-tinta-suave transition-colors duration-500 group-hover:text-white/85">
                  {v.texto}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
