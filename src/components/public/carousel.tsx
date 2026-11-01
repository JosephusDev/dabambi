"use client";

/**
 * Carrossel acessível (Embla): arrastar no telemóvel, setas, pontos e teclado (← →).
 * - Passagem automática opcional, que pára com o rato por cima ou com o foco lá dentro, e
 *   nunca liga com "reduzir movimento" activo.
 * - Marcação ARIA de carrossel (WAI-ARIA APG): região + diapositivos "n de m".
 */
import Autoplay from "embla-carousel-autoplay";
import useEmblaCarousel from "embla-carousel-react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Children, type ReactNode, useCallback, useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/utils";

type Props = {
  children: ReactNode;
  /** Nome do carrossel para leitores de ecrã. */
  rotulo: string;
  /** Classes de cada diapositivo (largura: ex. "basis-full sm:basis-1/2 lg:basis-1/3"). */
  slideClassName?: string;
  /** Milissegundos entre diapositivos (omitir = sem passagem automática). */
  automatico?: number;
  /** Fundo escuro (setas e pontos claros). */
  escuro?: boolean;
  className?: string;
  loop?: boolean;
};

export function Carrossel({
  children,
  rotulo,
  slideClassName = "basis-full",
  automatico,
  escuro = false,
  className,
  loop = true,
}: Props) {
  const slides = Children.toArray(children);
  const plugins = useMemo(
    () =>
      automatico
        ? [Autoplay({ delay: automatico, stopOnInteraction: false, stopOnMouseEnter: true, stopOnFocusIn: true })]
        : [],
    [automatico],
  );
  const [viewportRef, api] = useEmblaCarousel({ loop, align: "start", skipSnaps: false }, plugins);
  const [atual, setAtual] = useState(0);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    if (!api) return;
    const sincronizar = () => {
      setAtual(api.selectedScrollSnap());
      setTotal(api.scrollSnapList().length);
    };
    sincronizar();
    api.on("select", sincronizar).on("reInit", sincronizar);
    // Sem passagem automática para quem pede menos movimento.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) api.plugins().autoplay?.stop();
    return () => {
      api.off("select", sincronizar).off("reInit", sincronizar);
    };
  }, [api]);

  const anterior = useCallback(() => api?.scrollPrev(), [api]);
  const seguinte = useCallback(() => api?.scrollNext(), [api]);

  const botao = escuro
    ? "border-white/30 text-white hover:bg-white hover:text-navy"
    : "border-foreground/15 text-foreground hover:bg-foreground hover:text-background";

  return (
    <section
      aria-roledescription="carrossel"
      aria-label={rotulo}
      className={cn("relative", className)}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") anterior();
        if (e.key === "ArrowRight") seguinte();
      }}
    >
      <div ref={viewportRef} className="overflow-hidden">
        <ul className="-ml-4 flex touch-pan-y">
          {slides.map((slide, i) => (
            <li
              key={i}
              role="group"
              aria-roledescription="diapositivo"
              aria-label={`${i + 1} de ${slides.length}`}
              className={cn("min-w-0 shrink-0 grow-0 pl-4", slideClassName)}
            >
              {slide}
            </li>
          ))}
        </ul>
      </div>

      {total > 1 ? (
        <div className="mt-6 flex items-center justify-between gap-4">
          <div className="flex gap-1.5" role="group" aria-label="Escolher diapositivo">
            {Array.from({ length: total }, (_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => api?.scrollTo(i)}
                aria-label={`Ir para ${i + 1}`}
                aria-current={i === atual ? "true" : undefined}
                className={cn(
                  "h-1.5 rounded-full transition-all duration-300",
                  i === atual ? "w-8 bg-primary" : escuro ? "w-3 bg-white/35" : "w-3 bg-foreground/20",
                )}
              />
            ))}
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={anterior}
              aria-label="Anterior"
              className={cn("flex size-11 items-center justify-center rounded-full border transition-colors", botao)}
            >
              <ArrowLeft className="size-4" aria-hidden />
            </button>
            <button
              type="button"
              onClick={seguinte}
              aria-label="Seguinte"
              className={cn("flex size-11 items-center justify-center rounded-full border transition-colors", botao)}
            >
              <ArrowRight className="size-4" aria-hidden />
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}

/**
 * Imagens que se sucedem por desvanecimento (topo da página). Sem controlos visíveis além dos
 * pontos; cada imagem fica ~5 s. As imagens chegam já renderizadas (next/image no servidor).
 */
export function SequenciaImagens({ children, rotulo }: { children: ReactNode; rotulo: string }) {
  const imagens = Children.toArray(children);
  const [atual, setAtual] = useState(0);
  const [pausado, setPausado] = useState(false);

  useEffect(() => {
    if (imagens.length < 2 || pausado) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = window.setInterval(() => setAtual((i) => (i + 1) % imagens.length), 5000);
    return () => window.clearInterval(t);
  }, [imagens.length, pausado]);

  return (
    <div
      aria-roledescription="carrossel"
      aria-label={rotulo}
      className="relative"
      onMouseEnter={() => setPausado(true)}
      onMouseLeave={() => setPausado(false)}
      onFocus={() => setPausado(true)}
      onBlur={() => setPausado(false)}
    >
      <div className="grid">
        {imagens.map((img, i) => (
          <div
            key={i}
            aria-hidden={i !== atual}
            className={cn(
              "col-start-1 row-start-1 transition-opacity duration-1000 ease-out",
              i === atual ? "opacity-100" : "pointer-events-none opacity-0",
            )}
          >
            {img}
          </div>
        ))}
      </div>
      {imagens.length > 1 ? (
        <div className="absolute right-4 bottom-4 flex gap-1.5 rounded-full bg-black/45 px-2.5 py-2">
          {imagens.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setAtual(i)}
              aria-label={`Mostrar imagem ${i + 1} de ${imagens.length}`}
              aria-current={i === atual ? "true" : undefined}
              className={cn(
                "h-1.5 rounded-full transition-all duration-300",
                i === atual ? "w-6 bg-white" : "w-1.5 bg-white/50",
              )}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}
