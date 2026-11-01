/**
 * Página inicial (landing page). Gerada estaticamente e regenerada de hora a hora (ISR) ou
 * logo que o administrador altera o conteúdo em /admin/site.
 * As imagens passam pelo next/image: são servidas em WebP/AVIF e no tamanho certo para
 * cada ecrã, o que mantém a página leve em redes móveis lentas.
 */
import {
  ArrowRight,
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
  MonitorCog,
  Phone,
  Scale,
  Users,
  Video,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { fundoUrl, SiteImage } from "@/components/public/site-image";
import { Button } from "@/components/ui/button";
import { formatKz } from "@/lib/format";
import { telHref, whatsappHref } from "@/lib/validations/site-content";
import { db } from "@/server/db/client";
import { listActiveServices } from "@/server/services/catalog";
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

export default async function HomePage() {
  const [servicos, conteudo] = await Promise.all([listActiveServices(db), getConteudoSite()]);
  const { contactos: c, inicio, academia, software, dimensoes } = conteudo;
  const fundo = fundoUrl(inicio.fundoBanner, dimensoes);
  // O título termina com ponto final, a não ser que o administrador já tenha posto pontuação.
  const ultimaParte = inicio.tituloSublinhado || inicio.tituloDepois || inicio.tituloDestaque || inicio.tituloAntes;
  const pontoFinal = /[.!?…]$/.test(ultimaParte.trim()) ? "" : ".";
  const academiaWhatsapp = academia.whatsapp || c.whatsapp;

  return (
    <>
      {/* ───────────── HERO ───────────── */}
      <section className={fundo ? "relative overflow-hidden bg-navy text-white" : "relative overflow-hidden"}>
        {fundo ? (
          <>
            {/* Papel de fundo escolhido pelo administrador, com camada escura para o texto ser legível. */}
            <Image src={fundo} alt="" fill preload sizes="100vw" className="object-cover" />
            <div aria-hidden className="absolute inset-0 bg-gradient-to-r from-navy/95 via-navy/85 to-navy/60" />
          </>
        ) : (
          <>
            <div
              aria-hidden
              className="absolute inset-0 bg-dots [mask-image:linear-gradient(to_bottom,black,transparent)]"
            />
            <div
              aria-hidden
              className="absolute -top-40 -right-40 size-[36rem] rounded-full bg-primary/20 blur-3xl dark:bg-primary/10"
            />
            <div
              aria-hidden
              className="absolute -bottom-48 -left-32 size-[30rem] rounded-full bg-brand-blue/15 blur-3xl"
            />
          </>
        )}

        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 pt-12 pb-16 md:pt-20 lg:grid-cols-[1.05fr_1fr] lg:pb-24">
          <div>
            <p
              className={
                fundo
                  ? "inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-medium backdrop-blur sm:text-sm"
                  : "inline-flex items-center gap-2 rounded-full border bg-background/70 px-3 py-1 text-xs font-medium backdrop-blur sm:text-sm"
              }
            >
              <span className="size-2 rounded-full bg-primary" aria-hidden />
              {inicio.etiqueta}
            </p>
            <h1 className="mt-6 text-4xl leading-[1.05] font-extrabold tracking-tight text-balance sm:text-5xl lg:text-6xl">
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
                  <span className="relative whitespace-nowrap">
                    {inicio.tituloSublinhado}
                    <svg
                      aria-hidden
                      viewBox="0 0 200 12"
                      className="absolute -bottom-2 left-0 h-3 w-full text-primary"
                      preserveAspectRatio="none"
                    >
                      <path
                        d="M2 9c40-6 120-8 196-2"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="5"
                        strokeLinecap="round"
                      />
                    </svg>
                  </span>
                </>
              ) : null}
              {pontoFinal}
            </h1>
            <p
              className={
                fundo
                  ? "mt-6 max-w-xl text-lg leading-relaxed whitespace-pre-line text-white/85"
                  : "mt-6 max-w-xl text-lg leading-relaxed whitespace-pre-line text-muted-foreground"
              }
            >
              {inicio.subtitulo}
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button size="lg" asChild className="h-12 rounded-full px-7 text-base">
                <Link href="/cliente/marcar">
                  Marcar reunião <ArrowRight aria-hidden />
                </Link>
              </Button>
              <Button
                size="lg"
                variant="outline"
                asChild
                className={
                  fundo
                    ? "h-12 rounded-full border-white/40 bg-white/10 px-7 text-base text-white hover:bg-white/20 hover:text-white dark:bg-white/10"
                    : "h-12 rounded-full px-7 text-base"
                }
              >
                <a href={whatsappHref(c.whatsapp)} target="_blank" rel="noopener">
                  <MessageCircle aria-hidden /> Falar no WhatsApp
                  <span className="sr-only">(abre numa nova janela)</span>
                </a>
              </Button>
            </div>
            <ul className="mt-10 grid gap-3 text-sm sm:grid-cols-3">
              {inicio.confianca.map((texto, i) => {
                const Icon = ICONES_CONFIANCA[i % ICONES_CONFIANCA.length]!;
                return (
                  <li
                    key={texto}
                    className={
                      fundo ? "flex items-center gap-2 text-white/85" : "flex items-center gap-2 text-foreground/80"
                    }
                  >
                    <Icon
                      className={fundo ? "size-4 shrink-0 text-primary" : "size-4 shrink-0 text-brand-blue"}
                      aria-hidden
                    />
                    {texto}
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Folheto oficial + cartões flutuantes que mostram o produto (marcação e impostos). */}
          <div className="relative mx-auto w-full max-w-xl lg:max-w-none">
            <div className="relative rotate-1 overflow-hidden rounded-3xl border-8 border-background shadow-2xl ring-1 ring-black/5 dark:ring-white/10">
              <SiteImage
                imagemId={inicio.imagemBanner}
                dimensoes={dimensoes}
                origem={{ src: "/images/folheto-servicos.jpg", width: 1080, height: 720 }}
                alt={
                  inicio.imagemBanner
                    ? "Imagem de destaque da Dabambi Consultoria."
                    : "Folheto da Dabambi Consultoria com a lista de serviços: contabilidade e finanças, plano de negócio, fecho de contas, legalização de empresas, impostos, serviços jurídicos, recursos humanos, formação e venda de software de gestão."
                }
                sizes="(min-width: 1024px) 600px, 100vw"
                preload
                className="h-auto w-full"
              />
            </div>
            <div className="absolute -bottom-6 -left-2 w-60 rounded-2xl border bg-background p-4 text-foreground shadow-xl sm:-left-8">
              <p className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                <CalendarCheck className="size-4 text-success-foreground" aria-hidden /> Reunião confirmada
              </p>
              <p className="mt-1 font-semibold">Plano de negócio</p>
              <p className="text-sm text-muted-foreground">Quinta-feira · 09:00 · Presencial</p>
            </div>
            <div className="absolute -top-4 -right-2 hidden rounded-2xl bg-navy px-4 py-3 text-navy-foreground shadow-xl sm:block">
              <p className="text-xs opacity-80">Apuramento de imposto</p>
              <p className="font-semibold tracking-wide">IVA · IRT · IPU · Selo</p>
            </div>
          </div>
        </div>
      </section>

      {/* ───────────── SOFTWARE AGT ───────────── */}
      {software.visivel ? (
        <section aria-labelledby="software" className="border-y bg-muted/40">
          <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-6 lg:flex-row lg:items-center lg:gap-10">
            <h2 id="software" className="flex shrink-0 items-center gap-2 text-sm font-semibold">
              <MonitorCog className="size-5 text-brand-blue" aria-hidden />
              {software.titulo}
            </h2>
            <ul className="flex flex-wrap gap-2">
              {software.marcas.map((m) => (
                <li key={m} className="rounded-full bg-brand-blue-surface px-3 py-1 text-sm font-semibold text-white">
                  {m}
                </li>
              ))}
              {software.solucoes.map((s) => (
                <li key={s} className="rounded-full border bg-background px-3 py-1 text-sm text-foreground/80">
                  {s}
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      {/* ───────────── ÁREAS ───────────── */}
      <section aria-labelledby="areas" className="mx-auto max-w-7xl px-4 py-20">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold tracking-wide text-brand-blue uppercase">O que fazemos</p>
          <h2 id="areas" className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
            {inicio.areasTitulo}
          </h2>
        </div>
        <ul className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {inicio.areas.map(({ titulo, itens }, i) => {
            const Icon = ICONES_AREAS[i % ICONES_AREAS.length]!;
            return (
              <li
                key={titulo}
                className={
                  i === 0
                    ? "rounded-3xl bg-brand-blue-surface p-6 text-white"
                    : "rounded-3xl border bg-card p-6 transition-shadow hover:shadow-lg"
                }
              >
                <span
                  className={
                    i === 0
                      ? "inline-flex size-11 items-center justify-center rounded-2xl bg-white/15"
                      : "inline-flex size-11 items-center justify-center rounded-2xl bg-brand-blue-soft text-brand-blue"
                  }
                >
                  <Icon className="size-5" aria-hidden />
                </span>
                <h3 className="mt-5 text-lg font-semibold">{titulo}</h3>
                <ul className="mt-3 space-y-2 text-sm">
                  {itens.map((item) => (
                    <li key={item} className="flex gap-2">
                      <Check
                        className={
                          i === 0 ? "mt-0.5 size-4 shrink-0 text-primary" : "mt-0.5 size-4 shrink-0 text-brand-blue"
                        }
                        aria-hidden
                      />
                      <span className={i === 0 ? "text-white/90" : "text-muted-foreground"}>{item}</span>
                    </li>
                  ))}
                </ul>
              </li>
            );
          })}
        </ul>
      </section>

      {/* ───────────── COMO FUNCIONA ───────────── */}
      <section aria-labelledby="como" className="bg-muted/40">
        <div className="mx-auto max-w-7xl px-4 py-20">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-xl">
              <p className="text-sm font-semibold tracking-wide text-brand-blue uppercase">Como funciona</p>
              <h2 id="como" className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
                {inicio.passosTitulo}
              </h2>
            </div>
            <Button asChild variant="outline" className="rounded-full">
              <Link href="/registar">Criar conta gratuita</Link>
            </Button>
          </div>
          <ol className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {PASSOS.map(({ icon: Icon, titulo, texto }, i) => (
              <li key={titulo} className="relative">
                <div className="flex items-center gap-3">
                  <span className="flex size-10 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                    {i + 1}
                  </span>
                  {i < PASSOS.length - 1 ? (
                    <span aria-hidden className="hidden h-px flex-1 bg-border lg:block" />
                  ) : null}
                </div>
                <h3 className="mt-5 flex items-center gap-2 font-semibold">
                  <Icon className="size-4 text-brand-blue" aria-hidden /> {titulo}
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">{texto}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ───────────── SERVIÇOS MARCÁVEIS ───────────── */}
      {servicos.length > 0 ? (
        <section aria-labelledby="marcar" className="mx-auto max-w-7xl px-4 py-20">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-xl">
              <p className="text-sm font-semibold tracking-wide text-brand-blue uppercase">Marque já</p>
              <h2 id="marcar" className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
                Serviços com marcação online
              </h2>
            </div>
            <Link
              href="/servicos"
              className="inline-flex items-center gap-1 font-medium text-brand-blue hover:underline"
            >
              Ver todos <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
          <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {servicos.map((s) => (
              <li key={s.id}>
                <Link
                  href={`/servicos/${s.slug}`}
                  className="group flex h-full flex-col rounded-2xl border bg-card p-5 transition hover:-translate-y-0.5 hover:border-brand-blue/40 hover:shadow-lg"
                >
                  <span className="flex items-start justify-between gap-3">
                    <span className="font-semibold">{s.nome}</span>
                    <ArrowRight
                      className="size-4 shrink-0 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-brand-blue"
                      aria-hidden
                    />
                  </span>
                  <span className="mt-2 line-clamp-2 text-sm text-muted-foreground">{s.descricao}</span>
                  <span className="mt-auto flex items-center gap-4 pt-4 text-sm">
                    <span>
                      desde <strong>{formatKz(s.precoReferencia)}</strong>
                    </span>
                    <span className="inline-flex items-center gap-1 text-muted-foreground">
                      <Clock className="size-3.5" aria-hidden /> {s.duracaoMin} min
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* ───────────── ACADEMIA ───────────── */}
      {academia.visivel ? (
        <section aria-labelledby="academia" className="relative overflow-hidden bg-navy text-navy-foreground">
          <div aria-hidden className="absolute -top-24 right-1/3 size-96 rounded-full bg-brand-blue/50 blur-3xl" />
          <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-20 lg:grid-cols-2">
            <div>
              <p className="text-sm font-semibold tracking-wide text-primary uppercase">{academia.nome}</p>
              <h2 id="academia" className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
                {academia.titulo}
              </h2>
              <p className="mt-4 max-w-lg text-lg whitespace-pre-line opacity-85">{academia.descricao}</p>

              <div className="mt-8 rounded-3xl bg-white/10 p-6 ring-1 ring-white/15 backdrop-blur">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    {academia.etiquetaCurso ? (
                      <p className="mb-3 inline-flex rounded-full bg-primary px-2.5 py-0.5 text-xs font-bold text-primary-foreground">
                        {academia.etiquetaCurso}
                      </p>
                    ) : null}
                    <h3 className="text-xl font-semibold">{academia.curso}</h3>
                    {academia.cursoSubtitulo ? <p className="opacity-80">{academia.cursoSubtitulo}</p> : null}
                  </div>
                  <div className="sm:text-right">
                    <p className="text-3xl font-extrabold text-primary">{formatKz(academia.preco)}</p>
                    {academia.duracao ? <p className="text-sm opacity-80">{academia.duracao}</p> : null}
                  </div>
                </div>
                <ul className="mt-5 grid gap-2 text-sm sm:grid-cols-3">
                  {academia.beneficios.map((v) => (
                    <li key={v} className="flex items-center gap-2">
                      <Check className="size-4 text-primary" aria-hidden /> {v}
                    </li>
                  ))}
                </ul>
                <div className="mt-6 flex flex-col gap-3 sm:flex-row">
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

            <div className="relative mx-auto grid w-full max-w-lg grid-cols-2 gap-4">
              <SiteImage
                imagemId={academia.imagens[0]}
                dimensoes={dimensoes}
                origem={{ src: "/images/curso-contabilidade-senior.jpg", width: 960, height: 960 }}
                alt={`Cartaz do curso ${academia.curso}.`}
                sizes="(min-width: 1024px) 260px, 50vw"
                className="h-auto w-full -rotate-2 rounded-2xl shadow-2xl ring-4 ring-white/10"
              />
              <SiteImage
                imagemId={academia.imagens[1]}
                dimensoes={dimensoes}
                origem={{ src: "/images/academia-cursos.jpg", width: 960, height: 960 }}
                alt={`Cartaz da ${academia.nome}.`}
                sizes="(min-width: 1024px) 260px, 50vw"
                className="mt-10 h-auto w-full rotate-2 rounded-2xl shadow-2xl ring-4 ring-white/10"
              />
            </div>
          </div>
        </section>
      ) : null}

      {/* ───────────── VISITE-NOS / CTA ───────────── */}
      <section aria-labelledby="visite" className="mx-auto max-w-7xl px-4 py-20">
        <div className="grid gap-6 overflow-hidden rounded-3xl border bg-card lg:grid-cols-[1.2fr_1fr]">
          <div className="p-8 sm:p-12">
            <h2 id="visite" className="text-3xl font-bold tracking-tight sm:text-4xl">
              Vamos conversar sobre o seu negócio?
            </h2>
            <p className="mt-4 max-w-lg text-muted-foreground">
              Marque a primeira reunião online ou visite-nos no centro da cidade. Respondemos em até um dia útil.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button size="lg" asChild className="h-12 rounded-full px-7">
                <Link href="/cliente/marcar">Marcar reunião</Link>
              </Button>
              <Button size="lg" variant="outline" asChild className="h-12 rounded-full px-7">
                <Link href="/contactos">Enviar mensagem</Link>
              </Button>
            </div>
          </div>
          <address className="flex flex-col justify-center gap-5 bg-brand-blue-soft p-8 not-italic sm:p-12">
            <p className="flex gap-3">
              <MapPin className="mt-0.5 size-5 shrink-0 text-brand-blue" aria-hidden />
              <span>
                <strong className="block">{c.morada}</strong>
                {c.referencia ? <span className="text-muted-foreground">{c.referencia}</span> : null}
                {c.mapaUrl ? (
                  <a
                    href={c.mapaUrl}
                    target="_blank"
                    rel="noopener"
                    className="mt-1 block text-sm font-medium text-brand-blue hover:underline"
                  >
                    Abrir no mapa<span className="sr-only"> (abre numa nova janela)</span>
                  </a>
                ) : null}
              </span>
            </p>
            <p className="flex gap-3">
              <Phone className="mt-0.5 size-5 shrink-0 text-brand-blue" aria-hidden />
              <span className="flex flex-col">
                {c.telefones.map((t) => (
                  <a key={t} href={telHref(t)} className="font-medium hover:underline">
                    {t}
                  </a>
                ))}
              </span>
            </p>
            <p className="flex gap-3">
              <Clock className="mt-0.5 size-5 shrink-0 text-brand-blue" aria-hidden />
              <span>{c.horario}</span>
            </p>
          </address>
        </div>
      </section>
    </>
  );
}
