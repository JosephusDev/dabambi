/**
 * Página de detalhe de um serviço. As páginas dos serviços existentes são geradas no build
 * (generateStaticParams); serviços novos são gerados no primeiro pedido e ficam em cache (ISR).
 */
import { Clock, Wallet } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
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
    <article className="mx-auto max-w-3xl px-4 py-12">
      <nav aria-label="Caminho" className="text-sm">
        <Link href="/servicos" className="text-brand-blue underline-offset-4 hover:underline">
          Serviços
        </Link>
        <span aria-hidden> / </span>
        <span aria-current="page">{servico.nome}</span>
      </nav>
      <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">{servico.nome}</h1>
      <p className="mt-4 text-lg text-muted-foreground">{servico.descricao}</p>

      <dl className="mt-8 grid gap-4 sm:grid-cols-2">
        <div className="rounded-lg border p-4">
          <dt className="flex items-center gap-2 text-sm text-muted-foreground">
            <Wallet className="size-4" aria-hidden /> Preço de referência
          </dt>
          <dd className="mt-1 text-xl font-semibold">{formatKz(servico.precoReferencia)}</dd>
        </div>
        <div className="rounded-lg border p-4">
          <dt className="flex items-center gap-2 text-sm text-muted-foreground">
            <Clock className="size-4" aria-hidden /> Duração da reunião
          </dt>
          <dd className="mt-1 text-xl font-semibold">{servico.duracaoMin} minutos</dd>
        </div>
      </dl>

      <div className="mt-10 flex flex-wrap gap-3">
        <Button size="lg" asChild>
          <Link href={`/cliente/marcar?servico=${servico.slug}`}>Marcar reunião</Link>
        </Button>
        <Button size="lg" variant="outline" asChild>
          <Link href="/contactos">Pedir informações</Link>
        </Button>
      </div>
    </article>
  );
}
