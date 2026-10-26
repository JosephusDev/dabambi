/**
 * Página inicial (landing page). Gerada estaticamente e regenerada de hora a hora (ISR).
 * As imagens passam pelo next/image: são servidas em WebP/AVIF e no tamanho certo para
 * cada ecrã, o que mantém a página leve em redes móveis lentas.
 */
import {
  ArrowRight,
  BadgeCheck,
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
  Video,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { formatKz } from "@/lib/format";
import { site } from "@/lib/site";
import { db } from "@/server/db/client";
import { listActiveServices } from "@/server/services/catalog";

export const revalidate = 3600;

/** Áreas de actuação, tal como constam no folheto oficial da empresa. */
const AREAS = [
  {
    icon: Landmark,
    titulo: "Contabilidade e impostos",
    itens: [
      "Contabilidade e finanças",
      "Organização contabilística",
      "Fecho de contas",
      "Apuramento de imposto: Selo, IVA, IPU, IRT e IAC",
    ],
  },
  {
    icon: Building2,
    titulo: "Empresas e investimento",
    itens: [
      "Criação e legalização de empresas",
      "Planos de negócio",
      "Projectos de investimento económico",
      "Intermediação de aluguer",
    ],
  },
  {
    icon: Scale,
    titulo: "Jurídico e pessoas",
    itens: ["Serviços jurídicos", "Recursos humanos", "Monografias"],
  },
  {
    icon: GraduationCap,
    titulo: "Formação avançada",
    itens: ["Cursos profissionais 100% práticos", "Estágio profissional", "Dabambi Academia"],
  },
] as const;

const CONFIANCA = [
  { icon: BadgeCheck, texto: "Software licenciado pela AGT" },
  { icon: Video, texto: "Presencial ou por vídeo" },
  { icon: Building2, texto: `NIF ${site.nif}` },
] as const;

const PASSOS = [
  { icon: CalendarCheck, titulo: "Marque online", texto: "Escolha o serviço, o consultor e um horário livre." },
  { icon: Video, titulo: "Reunião", texto: "No nosso escritório ou por videochamada, como preferir." },
  { icon: FileSignature, titulo: "Proposta", texto: "Recebe a proposta na área do cliente e aceita com um clique." },
  { icon: CalendarClock, titulo: "Acompanhamento", texto: "Veja em que fase está o seu processo, sem telefonar." },
] as const;

export default async function HomePage() {
  const servicos = await listActiveServices(db);
  const c = site.contactos;

  return (
    <>
      {/* ───────────── HERO ───────────── */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="absolute inset-0 bg-dots [mask-image:linear-gradient(to_bottom,black,transparent)]"
        />
        <div
          aria-hidden
          className="absolute -top-40 -right-40 size-[36rem] rounded-full bg-primary/20 blur-3xl dark:bg-primary/10"
        />
        <div aria-hidden className="absolute -bottom-48 -left-32 size-[30rem] rounded-full bg-brand-blue/15 blur-3xl" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 pt-12 pb-16 md:pt-20 lg:grid-cols-[1.05fr_1fr] lg:pb-24">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border bg-background/70 px-3 py-1 text-xs font-medium backdrop-blur sm:text-sm">
              <span className="size-2 rounded-full bg-primary" aria-hidden />
              Consultoria empresarial no centro do Uíge
            </p>
            <h1 className="mt-6 text-4xl leading-[1.05] font-extrabold tracking-tight text-balance sm:text-5xl lg:text-6xl">
              A sua empresa <span className="text-brand-blue">organizada</span>, legal e pronta para{" "}
              <span className="relative whitespace-nowrap">
                crescer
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
              .
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">
              Tratamos da contabilidade, dos impostos e da legalização, elaboramos o seu plano de negócio e formamos a
              sua equipa. Agora pode marcar reuniões e acompanhar os pedidos online.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button size="lg" asChild className="h-12 rounded-full px-7 text-base">
                <Link href="/cliente/marcar">
                  Marcar reunião <ArrowRight aria-hidden />
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild className="h-12 rounded-full px-7 text-base">
                <a href={c.whatsappHref} target="_blank" rel="noopener">
                  <MessageCircle aria-hidden /> Falar no WhatsApp
                  <span className="sr-only">(abre numa nova janela)</span>
                </a>
              </Button>
            </div>
            <ul className="mt-10 grid gap-3 text-sm sm:grid-cols-3">
              {CONFIANCA.map(({ icon: Icon, texto }) => (
                <li key={texto} className="flex items-center gap-2 text-foreground/80">
                  <Icon className="size-4 shrink-0 text-brand-blue" aria-hidden />
                  {texto}
                </li>
              ))}
            </ul>
          </div>

          {/* Folheto oficial + cartões flutuantes que mostram o produto (marcação e impostos). */}
          <div className="relative mx-auto w-full max-w-xl lg:max-w-none">
            <div className="relative rotate-1 overflow-hidden rounded-3xl border-8 border-background shadow-2xl ring-1 ring-black/5 dark:ring-white/10">
              <Image
                src="/images/folheto-servicos.jpg"
                alt="Folheto da Dabambi Consultoria com a lista de serviços: contabilidade e finanças, plano de negócio, fecho de contas, legalização de empresas, impostos, serviços jurídicos, recursos humanos, formação e venda de software de gestão."
                width={1080}
                height={720}
                sizes="(min-width: 1024px) 600px, 100vw"
                preload
                className="h-auto w-full"
              />
            </div>
            <div className="absolute -bottom-6 -left-2 w-60 rounded-2xl border bg-background p-4 shadow-xl sm:-left-8">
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
      <section aria-labelledby="software" className="border-y bg-muted/40">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-6 lg:flex-row lg:items-center lg:gap-10">
          <h2 id="software" className="flex shrink-0 items-center gap-2 text-sm font-semibold">
            <MonitorCog className="size-5 text-brand-blue" aria-hidden />
            Software de gestão licenciado pela AGT
          </h2>
          <ul className="flex flex-wrap gap-2">
            {site.software.marcas.map((m) => (
              <li key={m} className="rounded-full bg-brand-blue-surface px-3 py-1 text-sm font-semibold text-white">
                {m}
              </li>
            ))}
            {site.software.solucoes.map((s) => (
              <li key={s} className="rounded-full border bg-background px-3 py-1 text-sm text-foreground/80">
                {s}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ───────────── ÁREAS ───────────── */}
      <section aria-labelledby="areas" className="mx-auto max-w-7xl px-4 py-20">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold tracking-wide text-brand-blue uppercase">O que fazemos</p>
          <h2 id="areas" className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
            Tudo o que a sua empresa precisa, num só parceiro.
          </h2>
        </div>
        <ul className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {AREAS.map(({ icon: Icon, titulo, itens }, i) => (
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
          ))}
        </ul>
      </section>

      {/* ───────────── COMO FUNCIONA ───────────── */}
      <section aria-labelledby="como" className="bg-muted/40">
        <div className="mx-auto max-w-7xl px-4 py-20">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-xl">
              <p className="text-sm font-semibold tracking-wide text-brand-blue uppercase">Como funciona</p>
              <h2 id="como" className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
                Sem filas nem telefonemas.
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
      <section aria-labelledby="academia" className="relative overflow-hidden bg-navy text-navy-foreground">
        <div aria-hidden className="absolute -top-24 right-1/3 size-96 rounded-full bg-brand-blue/50 blur-3xl" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-20 lg:grid-cols-2">
          <div>
            <p className="text-sm font-semibold tracking-wide text-primary uppercase">{site.academia.nome}</p>
            <h2 id="academia" className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
              Cursos profissionais avançados, 100% práticos.
            </h2>
            <p className="mt-4 max-w-lg text-lg opacity-85">
              Formação para quem quer trabalhar em contabilidade e gestão, com os programas que as empresas usam.
            </p>

            <div className="mt-8 rounded-3xl bg-white/10 p-6 ring-1 ring-white/15 backdrop-blur">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="inline-flex rounded-full bg-primary px-2.5 py-0.5 text-xs font-bold text-primary-foreground">
                    Inscrições abertas
                  </p>
                  <h3 className="mt-3 text-xl font-semibold">Contabilidade Sénior</h3>
                  <p className="opacity-80">Primavera e Excel</p>
                </div>
                <div className="sm:text-right">
                  <p className="text-3xl font-extrabold text-primary">{formatKz(50000)}</p>
                  <p className="text-sm opacity-80">30 dias</p>
                </div>
              </div>
              <ul className="mt-5 grid gap-2 text-sm sm:grid-cols-3">
                {["100% prático", "Internet grátis", "Estágio profissional"].map((v) => (
                  <li key={v} className="flex items-center gap-2">
                    <Check className="size-4 text-primary" aria-hidden /> {v}
                  </li>
                ))}
              </ul>
              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <Button asChild className="rounded-full">
                  <a href={site.academia.whatsappHref} target="_blank" rel="noopener">
                    <MessageCircle aria-hidden /> Inscrever-me pelo WhatsApp
                    <span className="sr-only">(abre numa nova janela)</span>
                  </a>
                </Button>
                <a
                  href={site.academia.telefones[0].href}
                  className="inline-flex items-center justify-center gap-2 text-sm hover:underline"
                >
                  <Phone className="size-4" aria-hidden /> {site.academia.telefones.map((t) => t.label).join(" · ")}
                </a>
              </div>
            </div>
          </div>

          <div className="relative mx-auto grid w-full max-w-lg grid-cols-2 gap-4">
            <Image
              src="/images/curso-contabilidade-senior.jpg"
              alt="Cartaz do curso de Contabilidade Sénior (Primavera e Excel): 50 000 Kz, 30 dias, 100% prático, internet grátis e estágio profissional."
              width={960}
              height={960}
              sizes="(min-width: 1024px) 260px, 50vw"
              className="h-auto w-full -rotate-2 rounded-2xl shadow-2xl ring-4 ring-white/10"
            />
            <Image
              src="/images/academia-cursos.jpg"
              alt="Cartaz da Dabambi Academia: cursos profissionais avançados."
              width={960}
              height={960}
              sizes="(min-width: 1024px) 260px, 50vw"
              className="mt-10 h-auto w-full rotate-2 rounded-2xl shadow-2xl ring-4 ring-white/10"
            />
          </div>
        </div>
      </section>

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
                <span className="text-muted-foreground">{c.referencia}</span>
                <a
                  href={c.mapaHref}
                  target="_blank"
                  rel="noopener"
                  className="mt-1 block text-sm font-medium text-brand-blue hover:underline"
                >
                  Abrir no mapa<span className="sr-only"> (abre numa nova janela)</span>
                </a>
              </span>
            </p>
            <p className="flex gap-3">
              <Phone className="mt-0.5 size-5 shrink-0 text-brand-blue" aria-hidden />
              <span className="flex flex-col">
                {c.telefones.map((t) => (
                  <a key={t.href} href={t.href} className="font-medium hover:underline">
                    {t.label}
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
