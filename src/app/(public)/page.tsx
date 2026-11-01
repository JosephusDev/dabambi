/**
 * Página inicial (landing page). Gerada estaticamente e regenerada de hora a hora (ISR) ou
 * logo que o administrador altera o conteúdo em /admin/site.
 *
 * Linguagem visual: papel quente, tinta quase preta, azul do logótipo para acções e amarelo
 * como destaque — sempre cor sólida, sem gradientes. Tipografia fluida (texto-display,
 * texto-titulo…) e margens fluidas (contentor, secao) definidas em globals.css.
 * Movimento: título palavra a palavra, imagem que se revela em cortina, contadores, faixa
 * contínua, carrosséis e secções que aparecem ao rolar (`data-surgir`).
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
import { type CSSProperties, Fragment, type ReactNode } from "react";
import { Carrossel, SequenciaImagens } from "@/components/public/carousel";
import { Contador } from "@/components/public/motion";
import { fundoUrl, SiteImage } from "@/components/public/site-image";
import { formatKz, initials } from "@/lib/format";
import { cn } from "@/lib/utils";
import { mediaUrl, telHref, whatsappHref } from "@/lib/validations/site-content";
import { db } from "@/server/db/client";
import { listActiveServices, listPublicTeam } from "@/server/services/catalog";
import { getConteudoSite } from "@/server/site";

export const revalidate = 3600;

const ICONES_AREAS = [Landmark, Building2, Scale, GraduationCap, Briefcase, Users] as const;
const ICONES_CONFIANCA = [BadgeCheck, Video, Building2, Check] as const;

const PASSOS = [
  { icon: CalendarCheck, titulo: "Marque online", texto: "Escolha o serviço, o consultor e um horário livre." },
  { icon: Video, titulo: "Reunião", texto: "No nosso escritório ou por videochamada, como preferir." },
  { icon: FileSignature, titulo: "Proposta", texto: "Recebe a proposta na área do cliente e aceita com um clique." },
  { icon: CalendarClock, titulo: "Acompanhamento", texto: "Veja em que fase está o seu processo, sem telefonar." },
] as const;

const atraso = (n: number) => ({ "--atraso": n }) as CSSProperties;

/** Etiqueta de secção (pequena, em maiúsculas, com traço amarelo). */
function Etiqueta({ children, claro = false }: { children: ReactNode; claro?: boolean }) {
  return (
    <p className={cn("flex items-center gap-3 texto-etiqueta", claro ? "text-ouro" : "text-azul")}>
      <span aria-hidden className="h-0.5 w-8 rounded-full bg-ouro" />
      {children}
    </p>
  );
}

/** Divide um texto em palavras que sobem uma a uma (cada palavra numa "janela" que a recorta). */
function Palavras({
  texto,
  inicio = 0,
  className,
  sufixo,
}: {
  texto: string;
  inicio?: number;
  className?: string;
  /** Pontuação colada à última palavra, sem a cor dela (ex.: a vírgula depois do destaque). */
  sufixo?: string;
}) {
  const palavras = texto.split(/\s+/).filter(Boolean);
  return (
    <>
      {palavras.map((p, i) => (
        <Fragment key={i}>
          {i > 0 ? " " : null}
          <span className="inline-block overflow-hidden pb-[0.08em] align-bottom">
            <span className={cn("animate-palavra", className)} style={atraso(inicio + i)}>
              {p}
            </span>
            {sufixo && i === palavras.length - 1 ? (
              <span className="animate-palavra" style={atraso(inicio + i)}>
                {sufixo}
              </span>
            ) : null}
          </span>
        </Fragment>
      ))}
    </>
  );
}

/** Botão principal: pílula escura com círculo amarelo que roda ao passar o rato. */
function BotaoPrincipal({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  return (
    <Link
      href={href}
      className={cn(
        "group inline-flex h-14 items-center justify-between gap-4 rounded-full bg-tinta pr-2 pl-7 font-semibold text-papel transition-colors duration-300 hover:bg-azul hover:text-white dark:hover:text-noite",
        className,
      )}
    >
      {children}
      <span className="flex size-10 items-center justify-center rounded-full bg-ouro text-ouro-tinta transition-transform duration-300 group-hover:rotate-45">
        <ArrowUpRight className="size-5" aria-hidden />
      </span>
    </Link>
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
  const ultimaParte = inicio.tituloSublinhado || inicio.tituloDepois || inicio.tituloDestaque || inicio.tituloAntes;
  const pontoFinal = /[.!?…]$/.test(ultimaParte.trim()) ? "" : ".";
  const academiaWhatsapp = academia.whatsapp || c.whatsapp;

  // Contagem de palavras para encadear os atrasos do título.
  const nPal = (t: string) => t.split(/\s+/).filter(Boolean).length;
  const n1 = nPal(inicio.tituloAntes);
  const n2 = n1 + nPal(inicio.tituloDestaque);
  // Pontuação no início da continuação (", legal e…") fica colada à palavra em destaque.
  const pontuacao = inicio.tituloDestaque ? (inicio.tituloDepois.match(/^[,.;:!?…]+/)?.[0] ?? "") : "";
  const depois = inicio.tituloDepois.slice(pontuacao.length).trim();
  const n3 = n2 + nPal(depois);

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

  const faixa = [...software.marcas, ...software.solucoes];

  return (
    <>
      {/* ═════════════ TOPO ═════════════ */}
      <section className={cn("relative overflow-hidden", fundo && "bg-noite text-white")}>
        {fundo ? (
          <>
            <Image src={fundo} alt="" fill preload sizes="100vw" className="object-cover" />
            <div aria-hidden className="absolute inset-0 bg-noite/85" />
          </>
        ) : null}

        <div className="relative contentor pt-[clamp(2rem,1rem+4vw,5rem)] pb-[clamp(3rem,2rem+4vw,6rem)]">
          <div className="grid gap-y-8 lg:grid-cols-12 lg:items-end lg:gap-x-10">
            <div className="lg:col-span-8">
              <p
                className={cn(
                  "inline-flex animate-entrar items-center gap-2.5 rounded-full border px-3.5 py-1.5 text-sm font-medium",
                  fundo ? "border-white/25 bg-white/10" : "border-linha bg-card",
                )}
              >
                <span className="relative flex size-2" aria-hidden>
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-ouro opacity-75" />
                  <span className="relative inline-flex size-2 rounded-full bg-ouro" />
                </span>
                {inicio.etiqueta}
              </p>
              <h1 className="mt-6 texto-display text-balance">
                <Palavras texto={inicio.tituloAntes} />{" "}
                {inicio.tituloDestaque ? (
                  <>
                    <Palavras
                      texto={inicio.tituloDestaque}
                      inicio={n1}
                      className={fundo ? "text-ouro" : "text-azul"}
                      sufixo={pontuacao}
                    />{" "}
                  </>
                ) : null}
                <Palavras texto={depois} inicio={n2} />{" "}
                {inicio.tituloSublinhado ? (
                  <span className="relative inline-block whitespace-nowrap">
                    <Palavras texto={inicio.tituloSublinhado + pontoFinal} inicio={n3} className="relative z-10" />
                    <span
                      aria-hidden
                      className="absolute inset-x-0 bottom-[0.12em] h-[0.22em] animate-sublinhar rounded-full bg-ouro"
                    />
                  </span>
                ) : (
                  pontoFinal
                )}
              </h1>
            </div>

            <div className="lg:col-span-4 lg:pb-3">
              <p
                style={atraso(6)}
                className={cn(
                  "animate-entrar texto-lead whitespace-pre-line",
                  fundo ? "text-white/80" : "text-tinta-suave",
                )}
              >
                {inicio.subtitulo}
              </p>
              <div
                style={atraso(7)}
                className="mt-7 flex animate-entrar flex-col gap-3 sm:flex-row lg:flex-col xl:flex-row"
              >
                <BotaoPrincipal href="/cliente/marcar" className={fundo ? "bg-white text-noite" : undefined}>
                  Marcar reunião
                </BotaoPrincipal>
                <a
                  href={whatsappHref(c.whatsapp)}
                  target="_blank"
                  rel="noopener"
                  className={cn(
                    "inline-flex h-14 items-center justify-center gap-2 rounded-full border px-7 font-semibold transition-colors duration-300",
                    fundo
                      ? "border-white/30 hover:bg-white hover:text-noite"
                      : "border-tinta/20 hover:border-tinta hover:bg-tinta hover:text-papel",
                  )}
                >
                  <MessageCircle className="size-5" aria-hidden /> WhatsApp
                  <span className="sr-only">(abre numa nova janela)</span>
                </a>
              </div>
            </div>
          </div>

          {/* Mosaico: imagem grande (que se revela em cortina) + três cartões. */}
          <div className="mt-[clamp(2.5rem,2rem+3vw,4.5rem)] grid gap-4 lg:grid-cols-12">
            <div className="relative animate-cortina overflow-hidden rounded-[2rem] bg-azul lg:col-span-8">
              <SequenciaImagens rotulo="Imagens da Dabambi Consultoria">
                {imagensTopo.map((img, i) => (
                  <div key={i} className="flex aspect-[4/3] items-center justify-center sm:aspect-[16/10]">
                    <SiteImage
                      imagemId={img.id}
                      dimensoes={dimensoes}
                      origem={img.origem}
                      alt={img.alt}
                      sizes="(min-width: 1024px) 840px, 100vw"
                      preload={i === 0}
                      className="h-full w-full object-contain"
                    />
                  </div>
                ))}
              </SequenciaImagens>
            </div>

            <div className="grid gap-4 sm:grid-cols-3 lg:col-span-4 lg:grid-cols-1">
              <div
                style={atraso(8)}
                className="flex animate-entrar flex-col justify-between rounded-[2rem] bg-noite p-7 text-white"
              >
                <p className="text-sm text-white/70">Serviços com marcação online</p>
                <p className="mt-6 font-[family-name:var(--font-display)] text-6xl font-bold tracking-tight">
                  <Contador valor={servicos.length} />
                </p>
              </div>
              <div
                style={atraso(9)}
                className="flex animate-entrar flex-col justify-between rounded-[2rem] bg-ouro p-7 text-ouro-tinta"
              >
                <p className="text-sm opacity-80">Apuramento de imposto</p>
                <p className="mt-6 texto-subtitulo">IVA · IRT · IPU · Selo · IAC</p>
              </div>
              <div
                style={atraso(10)}
                className="flex animate-entrar flex-col justify-between rounded-[2rem] border border-linha bg-card p-7"
              >
                <p className="flex items-center gap-2 text-sm text-tinta-suave">
                  <CalendarCheck className="size-4 text-azul" aria-hidden /> Reunião confirmada
                </p>
                <div className="mt-6">
                  <p className="texto-subtitulo">Plano de negócio</p>
                  <p className="text-sm text-tinta-suave">Quinta-feira · 09:00 · Presencial</p>
                </div>
              </div>
            </div>
          </div>

          <ul
            style={atraso(11)}
            className={cn(
              "mt-8 flex animate-entrar flex-wrap gap-x-8 gap-y-3 text-sm",
              fundo ? "text-white/80" : "text-tinta-suave",
            )}
          >
            {inicio.confianca.map((texto, i) => {
              const Icon = ICONES_CONFIANCA[i % ICONES_CONFIANCA.length]!;
              return (
                <li key={texto} className="flex items-center gap-2">
                  <Icon className={cn("size-4 shrink-0", fundo ? "text-ouro" : "text-azul")} aria-hidden />
                  {texto}
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* ═════════════ FAIXA DE SOFTWARE ═════════════ */}
      {software.visivel && faixa.length > 0 ? (
        <section aria-label={software.titulo} className="overflow-hidden bg-noite py-6 text-white sm:py-8">
          <h2 className="sr-only">{software.titulo}</h2>
          {/* Duas cópias seguidas: a animação desloca 50% e recomeça sem salto. */}
          <div className="flex w-max animate-faixa">
            {[0, 1].map((copia) => (
              <ul key={copia} aria-hidden={copia === 1} className="flex shrink-0 items-center">
                <li className="flex items-center px-6 font-[family-name:var(--font-display)] text-[clamp(1.4rem,1rem+1.8vw,2.6rem)] font-semibold tracking-tight whitespace-nowrap text-ouro">
                  {software.titulo}
                </li>
                {faixa.map((t, i) => (
                  <li key={`${t}-${i}`} className="flex items-center whitespace-nowrap">
                    <span aria-hidden className="text-[clamp(1rem,0.8rem+1vw,1.6rem)] text-ouro">
                      ✦
                    </span>
                    <span
                      className={cn(
                        "px-6 font-[family-name:var(--font-display)] text-[clamp(1.4rem,1rem+1.8vw,2.6rem)] font-semibold tracking-tight",
                        i < software.marcas.length ? "text-white" : "text-white/55",
                      )}
                    >
                      {t}
                    </span>
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </section>
      ) : null}

      {/* ═════════════ O QUE FAZEMOS ═════════════ */}
      <section aria-labelledby="areas" className="secao">
        <div className="contentor">
          <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
            <div data-surgir className="lg:col-span-7">
              <Etiqueta>O que fazemos</Etiqueta>
              <h2 id="areas" className="mt-5 texto-titulo text-balance">
                {inicio.areasTitulo}
              </h2>
            </div>
            <div data-surgir style={atraso(1)} className="lg:col-span-4 lg:col-start-9">
              <p className="texto-lead text-tinta-suave">
                Contabilidade, impostos, legalização, gestão e formação — tratados por quem conhece as empresas do Uíge.
              </p>
              <Link href="/servicos" className="group mt-5 inline-flex items-center gap-2 font-semibold text-azul">
                Ver todos os serviços
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
              </Link>
            </div>
          </div>

          <ul
            className={cn(
              "mt-[clamp(2.5rem,2rem+3vw,4.5rem)] grid gap-4 sm:grid-cols-2",
              inicio.areas.length > 4 ? "lg:grid-cols-3" : "lg:grid-cols-4",
            )}
          >
            {inicio.areas.map(({ titulo, itens }, i) => {
              const Icon = ICONES_AREAS[i % ICONES_AREAS.length]!;
              return (
                <li
                  key={titulo}
                  data-surgir
                  style={atraso(i)}
                  className="group relative flex flex-col rounded-[2rem] border border-linha bg-card p-7 transition-colors duration-500 hover:border-azul hover:bg-azul hover:text-white lg:min-h-[22rem]"
                >
                  <div className="flex items-start justify-between">
                    <span className="flex size-14 items-center justify-center rounded-2xl bg-azul-claro text-azul transition-colors duration-500 group-hover:bg-white/15 group-hover:text-white">
                      <Icon className="size-6" aria-hidden />
                    </span>
                    <span className="font-[family-name:var(--font-display)] text-lg font-semibold text-tinta/25 transition-colors duration-500 group-hover:text-white/50">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                  </div>
                  <h3 className="mt-auto pt-8 texto-subtitulo lg:pt-10">{titulo}</h3>
                  <ul className="mt-4 space-y-2 text-sm">
                    {itens.map((item) => (
                      <li key={item} className="flex gap-2">
                        <Check
                          className="mt-0.5 size-4 shrink-0 text-azul transition-colors duration-500 group-hover:text-ouro"
                          aria-hidden
                        />
                        <span className="text-tinta-suave transition-colors duration-500 group-hover:text-white/85">
                          {item}
                        </span>
                      </li>
                    ))}
                  </ul>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* ═════════════ COMO FUNCIONA ═════════════ */}
      <section aria-labelledby="como" className="bg-papel-2 secao">
        <div className="contentor">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div data-surgir className="max-w-2xl">
              <Etiqueta>Como funciona</Etiqueta>
              <h2 id="como" className="mt-5 texto-titulo text-balance">
                {inicio.passosTitulo}
              </h2>
            </div>
            <div data-surgir style={atraso(1)}>
              <BotaoPrincipal href="/registar">Criar conta gratuita</BotaoPrincipal>
            </div>
          </div>

          <div className="relative mt-[clamp(3rem,2rem+4vw,5.5rem)]">
            {/* Linha que se desenha da esquerda para a direita ao entrar no ecrã. */}
            <div
              data-surgir="linha"
              aria-hidden
              className="absolute top-7 right-0 left-0 hidden h-0.5 bg-tinta/15 lg:block"
            />
            <ol className="relative grid gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
              {PASSOS.map(({ icon: Icon, titulo, texto }, i) => (
                <li key={titulo} data-surgir style={atraso(i + 1)}>
                  <span className="flex size-14 items-center justify-center rounded-full bg-tinta font-[family-name:var(--font-display)] text-lg font-bold text-papel ring-8 ring-papel-2">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <h3 className="mt-7 flex items-center gap-2 texto-subtitulo">
                    <Icon className="size-5 text-azul" aria-hidden /> {titulo}
                  </h3>
                  <p className="mt-2 text-tinta-suave">{texto}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* ═════════════ SERVIÇOS ═════════════ */}
      {servicos.length > 0 ? (
        <section aria-labelledby="marcar" className="overflow-hidden secao">
          <div className="contentor">
            <div data-surgir className="max-w-2xl">
              <Etiqueta>Marque já</Etiqueta>
              <h2 id="marcar" className="mt-5 texto-titulo text-balance">
                Serviços com marcação online
              </h2>
            </div>
            <div data-surgir style={atraso(1)} className="mt-[clamp(2.5rem,2rem+3vw,4rem)]">
              <Carrossel
                rotulo="Serviços com marcação online"
                slideClassName="basis-[86%] sm:basis-1/2 lg:basis-1/3"
                automatico={5500}
              >
                {servicos.map((s) => (
                  <Link
                    key={s.id}
                    href={`/servicos/${s.slug}`}
                    className="group flex h-full min-h-[19rem] flex-col rounded-[2rem] border border-linha bg-card p-7 transition-colors duration-500 hover:border-tinta hover:bg-tinta hover:text-papel"
                  >
                    <span className="flex items-start justify-between gap-4">
                      <span className="texto-subtitulo">{s.nome}</span>
                      <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-ouro text-ouro-tinta transition-transform duration-500 group-hover:rotate-45">
                        <ArrowUpRight className="size-5" aria-hidden />
                      </span>
                    </span>
                    <span className="mt-4 line-clamp-3 text-sm text-tinta-suave transition-colors duration-500 group-hover:text-papel/75">
                      {s.descricao}
                    </span>
                    <span className="mt-auto flex items-end justify-between gap-4 border-t border-linha pt-5 transition-colors duration-500 group-hover:border-papel/20">
                      <span>
                        <span className="block text-xs text-tinta-suave group-hover:text-papel/60">desde</span>
                        <span className="font-[family-name:var(--font-display)] text-2xl font-bold">
                          {formatKz(s.precoReferencia)}
                        </span>
                      </span>
                      <span className="inline-flex items-center gap-1 text-sm text-tinta-suave group-hover:text-papel/70">
                        <Clock className="size-4" aria-hidden /> {s.duracaoMin} min
                      </span>
                    </span>
                  </Link>
                ))}
              </Carrossel>
            </div>
          </div>
        </section>
      ) : null}

      {/* ═════════════ ACADEMIA ═════════════ */}
      {academia.visivel ? (
        <section aria-labelledby="academia" className="overflow-hidden bg-azul secao text-white dark:bg-azul-claro">
          <div className="contentor grid items-center gap-[clamp(2.5rem,2rem+3vw,5rem)] lg:grid-cols-2">
            <div data-surgir="esquerda">
              <Etiqueta claro>{academia.nome}</Etiqueta>
              <h2 id="academia" className="mt-5 texto-titulo text-balance">
                {academia.titulo}
              </h2>
              <p className="mt-5 max-w-lg texto-lead whitespace-pre-line text-white/80">{academia.descricao}</p>

              <div className="mt-10 rounded-[2rem] bg-white p-7 text-[#0e1726] sm:p-8">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    {academia.etiquetaCurso ? (
                      <p className="mb-3 inline-flex rounded-full bg-ouro px-3 py-1 text-xs font-bold text-ouro-tinta">
                        {academia.etiquetaCurso}
                      </p>
                    ) : null}
                    <h3 className="texto-subtitulo">{academia.curso}</h3>
                    {academia.cursoSubtitulo ? <p className="text-[#4b5567]">{academia.cursoSubtitulo}</p> : null}
                  </div>
                  <div className="sm:text-right">
                    <p className="font-[family-name:var(--font-display)] text-4xl font-bold tracking-tight text-[#0737b2]">
                      {formatKz(academia.preco)}
                    </p>
                    {academia.duracao ? <p className="text-sm text-[#4b5567]">{academia.duracao}</p> : null}
                  </div>
                </div>
                <ul className="mt-6 flex flex-wrap gap-2 text-sm">
                  {academia.beneficios.map((v) => (
                    <li key={v} className="inline-flex items-center gap-1.5 rounded-full bg-[#e4eafb] px-3 py-1">
                      <Check className="size-3.5 text-[#0737b2]" aria-hidden /> {v}
                    </li>
                  ))}
                </ul>
                <div className="mt-7 flex flex-col gap-4 sm:flex-row sm:items-center">
                  <a
                    href={whatsappHref(academiaWhatsapp)}
                    target="_blank"
                    rel="noopener"
                    className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#0e1726] px-6 font-semibold text-white transition-colors hover:bg-[#0737b2]"
                  >
                    <MessageCircle className="size-4" aria-hidden /> Inscrever-me
                    <span className="sr-only">pelo WhatsApp (abre numa nova janela)</span>
                  </a>
                  {academia.telefones[0] ? (
                    <a
                      href={telHref(academia.telefones[0])}
                      className="inline-flex items-center gap-2 text-sm hover:underline"
                    >
                      <Phone className="size-4" aria-hidden /> {academia.telefones.join(" · ")}
                    </a>
                  ) : null}
                </div>
              </div>
            </div>

            <div data-surgir="direita" className="mx-auto w-full max-w-xl">
              <Carrossel rotulo={`Cartazes da ${academia.nome}`} automatico={4500} escuro>
                {imagensTopo.slice(1).map((img, i) => (
                  <div key={i} className="overflow-hidden rounded-[2rem] bg-white/10">
                    <SiteImage
                      imagemId={img.id}
                      dimensoes={dimensoes}
                      origem={img.origem}
                      alt={img.alt}
                      sizes="(min-width: 1024px) 576px, 100vw"
                      className="aspect-square h-auto w-full object-cover"
                    />
                  </div>
                ))}
              </Carrossel>
            </div>
          </div>
        </section>
      ) : null}

      {/* ═════════════ EQUIPA ═════════════ */}
      {equipa.length > 0 ? (
        <section aria-labelledby="equipa" className="overflow-hidden secao">
          <div className="contentor">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div data-surgir className="max-w-2xl">
                <Etiqueta>A equipa</Etiqueta>
                <h2 id="equipa" className="mt-5 texto-titulo text-balance">
                  Quem trata do seu processo
                </h2>
              </div>
              <Link data-surgir href="/equipa" className="group inline-flex items-center gap-2 font-semibold text-azul">
                Conhecer a equipa
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
              </Link>
            </div>
            <div data-surgir style={atraso(1)} className="mt-[clamp(2.5rem,2rem+3vw,4rem)]">
              <Carrossel
                rotulo="Equipa"
                slideClassName="basis-[72%] sm:basis-1/2 lg:basis-1/4"
                loop={equipa.length > 4}
              >
                {equipa.map((m, i) => (
                  <article key={m.id} className="group">
                    <div
                      className={cn(
                        "relative flex aspect-[4/5] items-center justify-center overflow-hidden rounded-[2rem]",
                        ["bg-noite text-white", "bg-ouro text-ouro-tinta", "bg-azul text-white"][i % 3],
                      )}
                    >
                      {m.fotoId ? (
                        <Image
                          src={mediaUrl(m.fotoId)}
                          alt={`Fotografia de ${m.nome}`}
                          fill
                          sizes="(min-width: 1024px) 300px, 72vw"
                          className="object-cover transition-transform duration-700 group-hover:scale-105"
                        />
                      ) : (
                        <span
                          aria-hidden
                          className="font-[family-name:var(--font-display)] text-7xl font-bold tracking-tight transition-transform duration-700 group-hover:scale-110"
                        >
                          {initials(m.nome)}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-5 texto-subtitulo">{m.nome}</h3>
                    <p className="mt-1 text-sm text-azul">{m.especialidade}</p>
                  </article>
                ))}
              </Carrossel>
            </div>
          </div>
        </section>
      ) : null}

      {/* ═════════════ VISITE-NOS ═════════════ */}
      <section aria-labelledby="visite" className="border-t border-linha secao">
        <div className="contentor grid gap-[clamp(2rem,1.5rem+3vw,4rem)] lg:grid-cols-12">
          <div data-surgir className="lg:col-span-5">
            <Etiqueta>Visite-nos</Etiqueta>
            <h2 id="visite" className="mt-5 texto-titulo text-balance">
              No centro do Uíge.
            </h2>
            <p className="mt-5 texto-lead text-tinta-suave">
              Marque a primeira reunião online ou passe pelo escritório. Respondemos em até um dia útil.
            </p>
          </div>
          <ul className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
            <li data-surgir style={atraso(0)} className="rounded-[2rem] border border-linha bg-card p-7">
              <MapPin className="size-6 text-azul" aria-hidden />
              <p className="mt-6 font-semibold">{c.morada}</p>
              {c.referencia ? <p className="text-sm text-tinta-suave">{c.referencia}</p> : null}
              {c.mapaUrl ? (
                <a
                  href={c.mapaUrl}
                  target="_blank"
                  rel="noopener"
                  className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-azul hover:underline"
                >
                  Abrir no mapa <ArrowUpRight className="size-4" aria-hidden />
                  <span className="sr-only">(abre numa nova janela)</span>
                </a>
              ) : null}
            </li>
            <li data-surgir style={atraso(1)} className="rounded-[2rem] border border-linha bg-card p-7">
              <Phone className="size-6 text-azul" aria-hidden />
              <div className="mt-6 flex flex-col">
                {c.telefones.map((t) => (
                  <a key={t} href={telHref(t)} className="font-semibold hover:text-azul">
                    {t}
                  </a>
                ))}
              </div>
              <p className="text-sm text-tinta-suave">{c.email}</p>
            </li>
            <li data-surgir style={atraso(2)} className="rounded-[2rem] border border-linha bg-card p-7">
              <Clock className="size-6 text-azul" aria-hidden />
              <p className="mt-6 font-semibold">{c.horario}</p>
              <p className="text-sm text-tinta-suave">Presencial ou por videochamada</p>
            </li>
            <li data-surgir style={atraso(3)}>
              <a
                href={whatsappHref(c.whatsapp)}
                target="_blank"
                rel="noopener"
                className="group flex h-full flex-col justify-between rounded-[2rem] bg-ouro p-7 text-ouro-tinta"
              >
                <MessageCircle className="size-6" aria-hidden />
                <span className="mt-6 flex items-end justify-between gap-4">
                  <span className="texto-subtitulo">Fale connosco no WhatsApp</span>
                  <ArrowUpRight
                    className="size-6 shrink-0 transition-transform duration-300 group-hover:rotate-45"
                    aria-hidden
                  />
                </span>
                <span className="sr-only">(abre numa nova janela)</span>
              </a>
            </li>
          </ul>
        </div>
      </section>
    </>
  );
}
