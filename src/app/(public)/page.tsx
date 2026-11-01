/**
 * Página inicial (landing page). Gerada estaticamente e regenerada de hora a hora (ISR) ou
 * logo que o administrador altera o conteúdo em /admin/site.
 *
 * Linguagem visual: blocos de cor sólida da marca (azul-escuro, amarelo, branco), tipografia
 * grande e fotografias/cartazes reais — sem gradientes nem efeitos decorativos.
 * Movimento: entrada do topo ao carregar, secções que aparecem ao rolar (`data-surgir`),
 * carrosséis de cartões e imagens e uma faixa contínua de software. Tudo leve e desligado
 * para quem pede "reduzir movimento".
 */
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Briefcase,
  Building2,
  CalendarCheck,
  CalendarClock,
  Check,
  Clock,
  FileSignature,
  GraduationCap,
  Landmark,
  MapPin,
  MessageCircle,
  Phone,
  Scale,
  Users,
  Video,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { Carrossel, SequenciaImagens } from "@/components/public/carousel";
import { fundoUrl, SiteImage } from "@/components/public/site-image";
import { Button } from "@/components/ui/button";
import { formatKz, initials } from "@/lib/format";
import { cn } from "@/lib/utils";
import { mediaUrl, telHref, whatsappHref } from "@/lib/validations/site-content";
import { db } from "@/server/db/client";
import { listActiveServices, listPublicTeam } from "@/server/services/catalog";
import { getConteudoSite } from "@/server/site";

export const revalidate = 3600;

/** Ícones das áreas de actuação e dos selos de confiança (pela ordem em que aparecem). */
const ICONES_AREAS = [Landmark, Building2, Scale, GraduationCap, Briefcase, Users] as const;
const ICONES_CONFIANCA = [BadgeCheck, Video, Building2, Check] as const;

const PASSOS = [
  { icon: CalendarCheck, titulo: "Marque online", texto: "Escolha o serviço, o consultor e um horário livre." },
  { icon: Video, titulo: "Reunião", texto: "No nosso escritório ou por videochamada, como preferir." },
  { icon: FileSignature, titulo: "Proposta", texto: "Recebe a proposta na área do cliente e aceita com um clique." },
  { icon: CalendarClock, titulo: "Acompanhamento", texto: "Veja em que fase está o seu processo, sem telefonar." },
] as const;

/** Pequeno título de secção com traço amarelo. */
function Sobretitulo({ children, claro = false }: { children: ReactNode; claro?: boolean }) {
  return (
    <p
      className={cn(
        "flex items-center gap-3 text-xs font-semibold tracking-[0.16em] uppercase sm:text-sm",
        claro ? "text-primary" : "text-brand-blue",
      )}
    >
      <span aria-hidden className="h-0.5 w-8 bg-primary" />
      {children}
    </p>
  );
}

export default async function HomePage() {
  const [servicos, equipa, conteudo] = await Promise.all([
    listActiveServices(db),
    listPublicTeam(db),
    getConteudoSite(),
  ]);
  const { contactos: c, inicio, academia, software, dimensoes } = conteudo;
  const fundo = fundoUrl(inicio.fundoBanner, dimensoes);
  // O título termina com ponto final, a não ser que o administrador já tenha posto pontuação.
  const ultimaParte = inicio.tituloSublinhado || inicio.tituloDepois || inicio.tituloDestaque || inicio.tituloAntes;
  const pontoFinal = /[.!?…]$/.test(ultimaParte.trim()) ? "" : ".";
  const academiaWhatsapp = academia.whatsapp || c.whatsapp;

  /** Imagens que passam no topo: banner (editável) e os dois cartazes da academia. */
  const imagensTopo = [
    {
      id: inicio.imagemBanner,
      origem: { src: "/images/folheto-servicos.jpg", width: 1080, height: 720 },
      alt: inicio.imagemBanner
        ? "Imagem de destaque da Dabambi Consultoria."
        : "Folheto da Dabambi Consultoria com os serviços: contabilidade e finanças, plano de negócio, fecho de contas, legalização de empresas, impostos, serviços jurídicos, recursos humanos, formação e software de gestão.",
    },
    {
      id: academia.imagens[0],
      origem: { src: "/images/curso-contabilidade-senior.jpg", width: 960, height: 960 },
      alt: `Cartaz do curso ${academia.curso}.`,
    },
    {
      id: academia.imagens[1],
      origem: { src: "/images/academia-cursos.jpg", width: 960, height: 960 },
      alt: `Cartaz da ${academia.nome}.`,
    },
  ];

  // Faixa de software: marcas em destaque + soluções.
  const faixa = [
    ...software.marcas.map((t) => ({ t, marca: true })),
    ...software.solucoes.map((t) => ({ t, marca: false })),
  ];

  return (
    <>
      {/* ───────────── TOPO ───────────── */}
      <section className={fundo ? "relative overflow-hidden bg-navy text-white" : "relative overflow-hidden"}>
        {fundo ? (
          <>
            {/* Papel de fundo escolhido pelo administrador, com camada sólida para o texto ser legível. */}
            <Image src={fundo} alt="" fill preload sizes="100vw" className="object-cover" />
            <div aria-hidden className="absolute inset-0 bg-navy/85" />
          </>
        ) : null}

        <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-4 pt-10 pb-20 md:pt-16 lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:pb-28">
          <div>
            <p
              style={{ "--atraso": 0 } as React.CSSProperties}
              className={cn(
                "inline-flex animate-entrar items-center gap-2 rounded-full px-3 py-1 text-xs font-medium sm:text-sm",
                fundo ? "bg-white/10 ring-1 ring-white/25" : "bg-brand-blue-soft text-brand-blue",
              )}
            >
              <span className="relative flex size-2" aria-hidden>
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-60" />
                <span className="relative inline-flex size-2 rounded-full bg-primary" />
              </span>
              {inicio.etiqueta}
            </p>
            <h1
              style={{ "--atraso": 1 } as React.CSSProperties}
              className="mt-6 animate-entrar text-[clamp(2.6rem,6.2vw,4.75rem)] leading-[1.02] font-extrabold tracking-tight text-balance"
            >
              {inicio.tituloAntes}
              {inicio.tituloDestaque ? (
                <>
                  {" "}
                  <span className={fundo ? "text-primary" : "text-brand-blue"}>{inicio.tituloDestaque}</span>
                </>
              ) : null}
              {inicio.tituloDepois}
              {inicio.tituloSublinhado ? (
                <>
                  {" "}
                  <span className="relative inline-block whitespace-nowrap">
                    <span className="relative z-10">{inicio.tituloSublinhado}</span>
                    <span
                      aria-hidden
                      className="absolute inset-x-0 bottom-[0.08em] -z-0 h-[0.28em] origin-left animate-entrar bg-primary"
                      style={{ "--atraso": 5 } as React.CSSProperties}
                    />
                  </span>
                </>
              ) : null}
              {pontoFinal}
            </h1>
            <p
              style={{ "--atraso": 2 } as React.CSSProperties}
              className={cn(
                "mt-6 max-w-xl animate-entrar text-lg leading-relaxed whitespace-pre-line",
                fundo ? "text-white/85" : "text-muted-foreground",
              )}
            >
              {inicio.subtitulo}
            </p>
            <div
              style={{ "--atraso": 3 } as React.CSSProperties}
              className="mt-9 flex animate-entrar flex-col gap-3 sm:flex-row"
            >
              <Button size="lg" asChild className="group h-13 rounded-full px-7 text-base">
                <Link href="/cliente/marcar">
                  Marcar reunião
                  <ArrowRight className="transition-transform group-hover:translate-x-1" aria-hidden />
                </Link>
              </Button>
              <Button
                size="lg"
                variant="outline"
                asChild
                className={cn(
                  "h-13 rounded-full px-7 text-base",
                  fundo &&
                    "border-white/40 bg-transparent text-white hover:bg-white hover:text-navy dark:bg-transparent",
                )}
              >
                <a href={whatsappHref(c.whatsapp)} target="_blank" rel="noopener">
                  <MessageCircle aria-hidden /> Falar no WhatsApp
                  <span className="sr-only">(abre numa nova janela)</span>
                </a>
              </Button>
            </div>
            <ul
              style={{ "--atraso": 4 } as React.CSSProperties}
              className={cn(
                "mt-12 grid animate-entrar gap-3 border-t pt-6 text-sm sm:grid-cols-3",
                fundo ? "border-white/20" : "",
              )}
            >
              {inicio.confianca.map((texto, i) => {
                const Icon = ICONES_CONFIANCA[i % ICONES_CONFIANCA.length]!;
                return (
                  <li
                    key={texto}
                    className={cn("flex items-center gap-2", fundo ? "text-white/85" : "text-foreground/80")}
                  >
                    <Icon className={cn("size-4 shrink-0", fundo ? "text-primary" : "text-brand-blue")} aria-hidden />
                    {texto}
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Imagens a passar + cartões que mostram o produto. O bloco amarelo atrás é cor sólida. */}
          <div
            style={{ "--atraso": 2 } as React.CSSProperties}
            className="relative mx-auto w-full max-w-xl animate-entrar lg:max-w-none"
          >
            <div
              aria-hidden
              className="absolute -right-3 -bottom-3 h-full w-full rounded-[2rem] bg-primary sm:-right-5 sm:-bottom-5"
            />
            <div className="relative overflow-hidden rounded-[2rem] bg-brand-blue-surface ring-1 ring-black/5">
              <SequenciaImagens rotulo="Imagens da Dabambi Consultoria">
                {imagensTopo.map((img, i) => (
                  <div key={i} className="flex aspect-[5/4] items-center justify-center">
                    <SiteImage
                      imagemId={img.id}
                      dimensoes={dimensoes}
                      origem={img.origem}
                      alt={img.alt}
                      sizes="(min-width: 1024px) 600px, 100vw"
                      preload={i === 0}
                      className="h-full w-full object-contain"
                    />
                  </div>
                ))}
              </SequenciaImagens>
            </div>
            <div className="absolute -bottom-8 -left-2 w-60 animate-flutuar rounded-2xl border bg-background p-4 text-foreground shadow-xl sm:-left-10">
              <p className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                <CalendarCheck className="size-4 text-success-foreground" aria-hidden /> Reunião confirmada
              </p>
              <p className="mt-1 font-semibold">Plano de negócio</p>
              <p className="text-sm text-muted-foreground">Quinta-feira · 09:00 · Presencial</p>
            </div>
            <div
              className="absolute -top-5 -right-2 hidden animate-flutuar rounded-2xl bg-navy px-4 py-3 text-navy-foreground shadow-xl sm:block"
              style={{ animationDelay: "-3s" }}
            >
              <p className="text-xs opacity-80">Apuramento de imposto</p>
              <p className="font-semibold tracking-wide">IVA · IRT · IPU · Selo</p>
            </div>
          </div>
        </div>
      </section>

      {/* ───────────── FAIXA DE SOFTWARE ───────────── */}
      {software.visivel && faixa.length > 0 ? (
        <section aria-labelledby="software" className="overflow-hidden bg-navy text-navy-foreground">
          <div className="mx-auto flex max-w-7xl items-center">
            <h2
              id="software"
              className="relative z-10 shrink-0 bg-navy py-5 pr-6 pl-4 text-sm font-semibold sm:border-r sm:border-white/15"
            >
              <span className="hidden sm:inline">{software.titulo}</span>
              <span className="sm:hidden">Software AGT</span>
            </h2>
            <div className="min-w-0 flex-1 overflow-hidden py-5">
              {/* Duas cópias seguidas: a animação desloca 50% e recomeça sem salto. */}
              <div className="flex w-max animate-faixa">
                {[0, 1].map((copia) => (
                  <ul key={copia} aria-hidden={copia === 1} className="flex shrink-0 items-center">
                    {faixa.map(({ t, marca }) => (
                      <li key={t} className="flex items-center whitespace-nowrap">
                        <span className={cn("px-5 text-sm", marca ? "font-bold text-primary" : "text-white/80")}>
                          {t}
                        </span>
                        <span aria-hidden className="size-1 rounded-full bg-white/30" />
                      </li>
                    ))}
                  </ul>
                ))}
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {/* ───────────── O QUE FAZEMOS ───────────── */}
      <section aria-labelledby="areas" className="mx-auto max-w-7xl px-4 py-24">
        <div data-surgir className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <Sobretitulo>O que fazemos</Sobretitulo>
            <h2 id="areas" className="mt-4 text-3xl font-extrabold tracking-tight text-balance sm:text-5xl">
              {inicio.areasTitulo}
            </h2>
          </div>
          <Link
            href="/servicos"
            className="group inline-flex items-center gap-1 font-semibold text-brand-blue hover:underline"
          >
            Ver os serviços
            <ArrowUpRight
              className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              aria-hidden
            />
          </Link>
        </div>
        <ul
          className={cn(
            "mt-12 grid gap-4 md:grid-cols-2",
            inicio.areas.length > 4 ? "lg:grid-cols-3" : "lg:grid-cols-4",
          )}
        >
          {inicio.areas.map(({ titulo, itens }, i) => {
            const Icon = ICONES_AREAS[i % ICONES_AREAS.length]!;
            const destaque = i === 0;
            return (
              <li
                key={titulo}
                data-surgir
                style={{ "--atraso": i } as React.CSSProperties}
                className={cn(
                  "group relative rounded-3xl p-7 transition-[translate,box-shadow,border-color] duration-300 hover:-translate-y-1.5",
                  destaque
                    ? "bg-navy text-navy-foreground hover:shadow-2xl"
                    : "border bg-card hover:border-foreground/30 hover:shadow-xl",
                )}
              >
                <div className="flex items-start justify-between">
                  <span
                    className={cn(
                      "inline-flex size-12 items-center justify-center rounded-2xl transition-transform duration-300 group-hover:-rotate-6",
                      destaque ? "bg-primary text-primary-foreground" : "bg-brand-blue-soft text-brand-blue",
                    )}
                  >
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <span
                    aria-hidden
                    className={cn("text-sm font-bold tabular-nums", destaque ? "text-white/40" : "text-foreground/25")}
                  >
                    {String(i + 1).padStart(2, "0")}
                  </span>
                </div>
                <h3 className="mt-8 text-xl font-bold">{titulo}</h3>
                <ul className="mt-4 space-y-2.5 text-sm">
                  {itens.map((item) => (
                    <li key={item} className="flex gap-2">
                      <Check
                        className={cn("mt-0.5 size-4 shrink-0", destaque ? "text-primary" : "text-brand-blue")}
                        aria-hidden
                      />
                      <span className={destaque ? "text-white/85" : "text-muted-foreground"}>{item}</span>
                    </li>
                  ))}
                </ul>
              </li>
            );
          })}
        </ul>
      </section>

      {/* ───────────── COMO FUNCIONA ───────────── */}
      <section aria-labelledby="como" className="border-y bg-muted/50">
        <div className="mx-auto grid max-w-7xl gap-12 px-4 py-24 lg:grid-cols-[1fr_1.3fr] lg:gap-20">
          {/* Em ecrãs grandes o título fica fixo enquanto os passos passam. */}
          <div className="lg:sticky lg:top-32 lg:self-start" data-surgir="esquerda">
            <Sobretitulo>Como funciona</Sobretitulo>
            <h2 id="como" className="mt-4 text-3xl font-extrabold tracking-tight text-balance sm:text-5xl">
              {inicio.passosTitulo}
            </h2>
            <p className="mt-5 max-w-md text-lg text-muted-foreground">
              Do primeiro contacto à entrega, tudo fica registado na sua área de cliente.
            </p>
            <Button asChild size="lg" className="mt-8 rounded-full px-7">
              <Link href="/registar">Criar conta gratuita</Link>
            </Button>
          </div>
          <ol>
            {PASSOS.map(({ icon: Icon, titulo, texto }, i) => (
              <li
                key={titulo}
                data-surgir
                className="group grid grid-cols-[auto_1fr] gap-6 border-t border-foreground/10 py-8 first:border-t-0 first:pt-0 sm:gap-10"
              >
                <span className="text-5xl leading-none font-extrabold text-primary tabular-nums transition-transform duration-300 group-hover:-translate-y-1 sm:text-7xl">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div className="pt-1">
                  <h3 className="flex items-center gap-2 text-xl font-bold">
                    <Icon className="size-5 text-brand-blue" aria-hidden /> {titulo}
                  </h3>
                  <p className="mt-2 text-muted-foreground">{texto}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ───────────── SERVIÇOS (carrossel de cartões) ───────────── */}
      {servicos.length > 0 ? (
        <section aria-labelledby="marcar" className="mx-auto max-w-7xl px-4 py-24">
          <div data-surgir className="flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-xl">
              <Sobretitulo>Marque já</Sobretitulo>
              <h2 id="marcar" className="mt-4 text-3xl font-extrabold tracking-tight sm:text-5xl">
                Serviços com marcação online
              </h2>
            </div>
            <Link
              href="/servicos"
              className="group inline-flex items-center gap-1 font-semibold text-brand-blue hover:underline"
            >
              Ver todos
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
            </Link>
          </div>
          <div data-surgir className="mt-12">
            <Carrossel
              rotulo="Serviços com marcação online"
              slideClassName="basis-[85%] sm:basis-1/2 lg:basis-1/3"
              automatico={6000}
            >
              {servicos.map((s, i) => (
                <Link
                  key={s.id}
                  href={`/servicos/${s.slug}`}
                  className={cn(
                    "group flex h-full min-h-64 flex-col rounded-3xl p-7 transition-colors duration-300",
                    i % 3 === 0
                      ? "bg-brand-blue-surface text-white hover:bg-navy"
                      : "border bg-card hover:border-foreground/30",
                  )}
                >
                  <span className="flex items-start justify-between gap-3">
                    <span className="text-xl font-bold">{s.nome}</span>
                    <span
                      className={cn(
                        "flex size-10 shrink-0 items-center justify-center rounded-full transition-transform duration-300 group-hover:rotate-45",
                        i % 3 === 0 ? "bg-white text-navy" : "bg-primary text-primary-foreground",
                      )}
                    >
                      <ArrowUpRight className="size-4" aria-hidden />
                    </span>
                  </span>
                  <span
                    className={cn("mt-3 line-clamp-3 text-sm", i % 3 === 0 ? "text-white/80" : "text-muted-foreground")}
                  >
                    {s.descricao}
                  </span>
                  <span className="mt-auto flex items-center gap-4 pt-6 text-sm">
                    <span>
                      desde <strong className="text-base">{formatKz(s.precoReferencia)}</strong>
                    </span>
                    <span
                      className={cn(
                        "inline-flex items-center gap-1",
                        i % 3 === 0 ? "text-white/75" : "text-muted-foreground",
                      )}
                    >
                      <Clock className="size-3.5" aria-hidden /> {s.duracaoMin} min
                    </span>
                  </span>
                </Link>
              ))}
            </Carrossel>
          </div>
        </section>
      ) : null}

      {/* ───────────── ACADEMIA ───────────── */}
      {academia.visivel ? (
        <section aria-labelledby="academia" className="bg-navy text-navy-foreground">
          <div className="mx-auto grid max-w-7xl items-center gap-14 px-4 py-24 lg:grid-cols-2">
            <div data-surgir="esquerda">
              <Sobretitulo claro>{academia.nome}</Sobretitulo>
              <h2 id="academia" className="mt-4 text-3xl font-extrabold tracking-tight text-balance sm:text-5xl">
                {academia.titulo}
              </h2>
              <p className="mt-5 max-w-lg text-lg whitespace-pre-line text-white/80">{academia.descricao}</p>

              <div className="mt-10 rounded-3xl bg-white p-7 text-foreground dark:bg-card">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    {academia.etiquetaCurso ? (
                      <p className="mb-3 inline-flex rounded-full bg-primary px-2.5 py-0.5 text-xs font-bold text-primary-foreground">
                        {academia.etiquetaCurso}
                      </p>
                    ) : null}
                    <h3 className="text-2xl font-bold">{academia.curso}</h3>
                    {academia.cursoSubtitulo ? (
                      <p className="text-muted-foreground">{academia.cursoSubtitulo}</p>
                    ) : null}
                  </div>
                  <div className="sm:text-right">
                    <p className="text-3xl font-extrabold text-brand-blue">{formatKz(academia.preco)}</p>
                    {academia.duracao ? <p className="text-sm text-muted-foreground">{academia.duracao}</p> : null}
                  </div>
                </div>
                <ul className="mt-6 flex flex-wrap gap-2 text-sm">
                  {academia.beneficios.map((v) => (
                    <li key={v} className="inline-flex items-center gap-1.5 rounded-full bg-brand-blue-soft px-3 py-1">
                      <Check className="size-3.5 text-brand-blue" aria-hidden /> {v}
                    </li>
                  ))}
                </ul>
                <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
                  <Button asChild className="rounded-full">
                    <a href={whatsappHref(academiaWhatsapp)} target="_blank" rel="noopener">
                      <MessageCircle aria-hidden /> Inscrever-me pelo WhatsApp
                      <span className="sr-only">(abre numa nova janela)</span>
                    </a>
                  </Button>
                  {academia.telefones[0] ? (
                    <a
                      href={telHref(academia.telefones[0])}
                      className="inline-flex items-center justify-center gap-2 text-sm hover:underline"
                    >
                      <Phone className="size-4" aria-hidden /> {academia.telefones.join(" · ")}
                    </a>
                  ) : null}
                </div>
              </div>
            </div>

            <div data-surgir="direita" className="mx-auto w-full max-w-lg">
              <Carrossel rotulo={`Cartazes da ${academia.nome}`} automatico={4500} escuro>
                {imagensTopo.slice(1).map((img, i) => (
                  <div key={i} className="overflow-hidden rounded-3xl bg-white/5">
                    <SiteImage
                      imagemId={img.id}
                      dimensoes={dimensoes}
                      origem={img.origem}
                      alt={img.alt}
                      sizes="(min-width: 1024px) 512px, 100vw"
                      className="aspect-square h-auto w-full object-cover"
                    />
                  </div>
                ))}
              </Carrossel>
            </div>
          </div>
        </section>
      ) : null}

      {/* ───────────── EQUIPA (carrossel de cartões) ───────────── */}
      {equipa.length > 0 ? (
        <section aria-labelledby="equipa" className="mx-auto max-w-7xl px-4 py-24">
          <div data-surgir className="flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-xl">
              <Sobretitulo>A equipa</Sobretitulo>
              <h2 id="equipa" className="mt-4 text-3xl font-extrabold tracking-tight sm:text-5xl">
                Quem trata do seu processo
              </h2>
            </div>
            <Link
              href="/equipa"
              className="group inline-flex items-center gap-1 font-semibold text-brand-blue hover:underline"
            >
              Conhecer a equipa
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
            </Link>
          </div>
          <div data-surgir className="mt-12">
            <Carrossel rotulo="Equipa" slideClassName="basis-[75%] sm:basis-1/2 lg:basis-1/4" loop={equipa.length > 4}>
              {equipa.map((m, i) => (
                <article key={m.id} className="group">
                  <div
                    className={cn(
                      "relative flex aspect-[4/5] items-center justify-center overflow-hidden rounded-3xl",
                      i % 2 === 0 ? "bg-navy text-navy-foreground" : "bg-primary text-primary-foreground",
                    )}
                  >
                    {m.fotoId ? (
                      <Image
                        src={mediaUrl(m.fotoId)}
                        alt={`Fotografia de ${m.nome}`}
                        fill
                        sizes="(min-width: 1024px) 300px, 75vw"
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <span aria-hidden className="text-6xl font-extrabold tracking-tight">
                        {initials(m.nome)}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-4 text-lg font-bold">{m.nome}</h3>
                  <p className="text-sm text-brand-blue">{m.especialidade}</p>
                </article>
              ))}
            </Carrossel>
          </div>
        </section>
      ) : null}

      {/* ───────────── VAMOS CONVERSAR ───────────── */}
      <section aria-labelledby="visite" className="mx-auto max-w-7xl px-4 pb-24">
        <div
          data-surgir="escala"
          className="grid overflow-hidden rounded-[2rem] bg-primary text-primary-foreground lg:grid-cols-[1.3fr_1fr]"
        >
          <div className="p-8 sm:p-14">
            <h2 id="visite" className="text-3xl font-extrabold tracking-tight text-balance sm:text-5xl">
              Vamos conversar sobre o seu negócio?
            </h2>
            <p className="mt-5 max-w-lg text-lg opacity-85">
              Marque a primeira reunião online ou visite-nos no centro da cidade. Respondemos em até um dia útil.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Button
                size="lg"
                asChild
                className="group h-13 rounded-full bg-navy px-7 text-navy-foreground hover:bg-navy/90"
              >
                <Link href="/cliente/marcar">
                  Marcar reunião
                  <ArrowRight className="transition-transform group-hover:translate-x-1" aria-hidden />
                </Link>
              </Button>
              <Button
                size="lg"
                variant="outline"
                asChild
                className="h-13 rounded-full border-primary-foreground/30 bg-transparent px-7 text-primary-foreground hover:bg-primary-foreground hover:text-primary dark:bg-transparent"
              >
                <Link href="/contactos">Enviar mensagem</Link>
              </Button>
            </div>
          </div>
          <address className="flex flex-col justify-center gap-6 bg-navy p-8 text-navy-foreground not-italic sm:p-14">
            <p className="flex gap-3">
              <MapPin className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
              <span>
                <strong className="block">{c.morada}</strong>
                {c.referencia ? <span className="text-white/75">{c.referencia}</span> : null}
                {c.mapaUrl ? (
                  <a
                    href={c.mapaUrl}
                    target="_blank"
                    rel="noopener"
                    className="mt-1 block text-sm font-medium text-primary hover:underline"
                  >
                    Abrir no mapa<span className="sr-only"> (abre numa nova janela)</span>
                  </a>
                ) : null}
              </span>
            </p>
            <p className="flex gap-3">
              <Phone className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
              <span className="flex flex-col">
                {c.telefones.map((t) => (
                  <a key={t} href={telHref(t)} className="font-medium hover:underline">
                    {t}
                  </a>
                ))}
              </span>
            </p>
            <p className="flex gap-3">
              <Clock className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
              <span>{c.horario}</span>
            </p>
          </address>
        </div>
      </section>
    </>
  );
}
