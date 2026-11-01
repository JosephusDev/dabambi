/**
 * Página de detalhe de um serviço. As páginas dos serviços existentes são geradas no build
 * (generateStaticParams); serviços novos são gerados no primeiro pedido e ficam em cache (ISR).
 */
import { Clock, Wallet } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatKz } from "@/lib/format";
import { db } from "@/server/db/client";
import { getActiveServiceBySlug, listActiveServices } from "@/server/services/catalog";

export const revalidate = 3600;

export async function generateStaticParams() {
  const servicos = await listActiveServices(db);
  return servicos.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: PageProps<"/servicos/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const servico = await getActiveServiceBySlug(db, slug);
  if (!servico) return { title: "Serviço não encontrado" };
  return {
    title: servico.nome,
    description: servico.descricao.slice(0, 160),
    openGraph: { title: servico.nome, description: servico.descricao.slice(0, 160) },
  };
}

export default async function ServicoPage({ params }: PageProps<"/servicos/[slug]">) {
  const { slug } = await params;
  const servico = await getActiveServiceBySlug(db, slug);
  if (!servico) notFound();

  return (
    <article className="contentor pt-[clamp(2rem,1.5rem+3vw,5rem)] pb-[clamp(4rem,3rem+5vw,8rem)]">
      <nav aria-label="Caminho" className="animate-entrar text-sm text-tinta-suave">
        <Link href="/servicos" className="font-medium text-azul underline-offset-4 hover:underline">
          Serviços
        </Link>
        <span aria-hidden> / </span>
        <span aria-current="page">{servico.nome}</span>
      </nav>
      <div className="mt-6 grid gap-10 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-8">
          <h1 className="animate-entrar texto-display text-balance" style={{ "--atraso": 1 } as React.CSSProperties}>
            {servico.nome}
          </h1>
          <p
            className="mt-6 max-w-2xl animate-entrar texto-lead text-tinta-suave"
            style={{ "--atraso": 2 } as React.CSSProperties}
          >
            {servico.descricao}
          </p>
        </div>
        <dl
          className="grid animate-entrar gap-4 sm:grid-cols-2 lg:col-span-4 lg:grid-cols-1"
          style={{ "--atraso": 3 } as React.CSSProperties}
        >
          <div className="rounded-[2rem] bg-tinta p-7 text-papel">
            <dt className="flex items-center gap-2 text-sm opacity-70">
              <Wallet className="size-4" aria-hidden /> Preço de referência
            </dt>
            <dd className="mt-4 font-[family-name:var(--font-display)] text-4xl font-bold tracking-tight">
              {formatKz(servico.precoReferencia)}
            </dd>
          </div>
          <div className="rounded-[2rem] bg-ouro p-7 text-ouro-tinta">
            <dt className="flex items-center gap-2 text-sm opacity-75">
              <Clock className="size-4" aria-hidden /> Duração da reunião
            </dt>
            <dd className="mt-4 font-[family-name:var(--font-display)] text-4xl font-bold tracking-tight">
              {servico.duracaoMin} min
            </dd>
          </div>
        </dl>
      </div>

      <div className="mt-12 flex animate-entrar flex-wrap gap-3" style={{ "--atraso": 4 } as React.CSSProperties}>
        <Link
          href={`/cliente/marcar?servico=${servico.slug}`}
          className="inline-flex h-14 items-center rounded-full bg-tinta px-8 font-semibold text-papel transition-colors hover:bg-azul hover:text-white"
        >
          Marcar reunião
        </Link>
        <Link
          href="/contactos"
          className="inline-flex h-14 items-center rounded-full border border-tinta/20 px-8 font-semibold transition-colors hover:bg-tinta hover:text-papel"
        >
          Pedir informações
        </Link>
      </div>
    </article>
  );
}
