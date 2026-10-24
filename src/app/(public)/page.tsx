/**
 * Página inicial. Gerada estaticamente e regenerada no máximo de hora a hora (ISR),
 * para carregar depressa mesmo com Internet fraca: só HTML, CSS e uma fonte, sem imagens pesadas.
 */
import { CalendarCheck, FileSignature, MessagesSquare, Timer } from "lucide-react";
import Link from "next/link";
import { ServiceCard } from "@/components/public/service-card";
import { Button } from "@/components/ui/button";
import { db } from "@/server/db/client";
import { listActiveServices } from "@/server/services/catalog";

export const revalidate = 3600;

const VANTAGENS = [
  {
    icon: CalendarCheck,
    titulo: "Marcação online",
    texto: "Escolha o serviço, o consultor e o horário livre — sem telefonemas nem deslocações.",
  },
  {
    icon: Timer,
    titulo: "Acompanhamento do pedido",
    texto: "Veja em que fase está o seu processo, do pedido recebido até à conclusão.",
  },
  {
    icon: FileSignature,
    titulo: "Propostas online",
    texto: "Receba, consulte e aceite as propostas na sua área privada, sem papéis.",
  },
  {
    icon: MessagesSquare,
    titulo: "Contacto directo",
    texto: "Troque mensagens com o seu consultor e receba propostas na área do cliente.",
  },
] as const;

export default async function HomePage() {
  const servicos = await listActiveServices(db);

  return (
    <>
      <section className="bg-navy text-navy-foreground">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-14 sm:py-20 md:grid-cols-[1.4fr_1fr] md:items-center">
          <div>
            <p className="text-sm font-semibold tracking-wide text-primary uppercase">
              Consultoria empresarial no Uíge
            </p>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-balance sm:text-5xl">
              Organize, legalize e faça crescer o seu negócio.
            </h1>
            <p className="mt-4 max-w-xl text-lg opacity-90">
              Planos de negócio, contabilidade e fiscalidade, recursos humanos e formação — agora com marcação de
              reuniões e acompanhamento dos pedidos online.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button size="lg" asChild>
                <Link href="/cliente/marcar">Marcar reunião</Link>
              </Button>
              <Button
                size="lg"
                variant="outline"
                asChild
                className="border-white/40 bg-transparent text-navy-foreground hover:bg-white/10 hover:text-white"
              >
                <Link href="/servicos">Ver serviços</Link>
              </Button>
            </div>
          </div>
          <ul className="grid gap-3 text-sm" aria-label="Números da Dabambi">
            <li className="rounded-lg border border-white/15 p-4">
              <strong className="block text-2xl text-primary">1 minuto</strong>
              para marcar uma reunião online
            </li>
            <li className="rounded-lg border border-white/15 p-4">
              <strong className="block text-2xl text-primary">6 áreas</strong>
              de consultoria especializada
            </li>
            <li className="rounded-lg border border-white/15 p-4">
              <strong className="block text-2xl text-primary">Área do cliente</strong>
              com pedidos, propostas e mensagens
            </li>
          </ul>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14" aria-labelledby="vantagens">
        <h2 id="vantagens" className="text-2xl font-bold tracking-tight">
          Tudo num só lugar
        </h2>
        <ul className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {VANTAGENS.map(({ icon: Icon, titulo, texto }) => (
            <li key={titulo} className="rounded-lg border p-5">
              <Icon className="size-6 text-brand" aria-hidden />
              <h3 className="mt-3 font-semibold">{titulo}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{texto}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="border-t bg-muted/40" aria-labelledby="servicos">
        <div className="mx-auto max-w-6xl px-4 py-14">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 id="servicos" className="text-2xl font-bold tracking-tight">
              Os nossos serviços
            </h2>
            <Link href="/servicos" className="font-medium text-brand underline-offset-4 hover:underline">
              Ver todos os serviços
            </Link>
          </div>
          {servicos.length === 0 ? (
            <p className="mt-6 text-muted-foreground">Os serviços estarão disponíveis brevemente.</p>
          ) : (
            <ul className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {servicos.map((s) => (
                <li key={s.id}>
                  <ServiceCard {...s} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 text-center">
        <h2 className="text-2xl font-bold tracking-tight">Pronto para começar?</h2>
        <p className="mx-auto mt-2 max-w-xl text-muted-foreground">
          Crie a sua conta gratuita e marque a primeira reunião com um dos nossos consultores.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button size="lg" asChild>
            <Link href="/registar">Criar conta</Link>
          </Button>
          <Button size="lg" variant="outline" asChild>
            <Link href="/contactos">Falar connosco</Link>
          </Button>
        </div>
      </section>
    </>
  );
}
