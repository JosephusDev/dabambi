/**
 * Cartão de serviço (página Serviços): mesma linguagem dos cartões da página inicial —
 * ao passar o rato fica escuro e a seta roda.
 */
import { ArrowUpRight, Clock } from "lucide-react";
import Link from "next/link";
import { formatKz } from "@/lib/format";

type Props = {
  nome: string;
  slug: string;
  descricao: string;
  precoReferencia: string;
  duracaoMin: number;
};

export function ServiceCard({ nome, slug, descricao, precoReferencia, duracaoMin }: Props) {
  return (
    <Link
      href={`/servicos/${slug}`}
      className="group flex h-full min-h-[19rem] flex-col rounded-[2rem] border border-linha bg-card p-7 transition-colors duration-500 hover:border-tinta hover:bg-tinta hover:text-papel"
    >
      <span className="flex items-start justify-between gap-4">
        <h3 className="texto-subtitulo">{nome}</h3>
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-ouro text-ouro-tinta transition-transform duration-500 group-hover:rotate-45">
          <ArrowUpRight className="size-5" aria-hidden />
        </span>
      </span>
      <span className="mt-4 line-clamp-3 text-sm text-tinta-suave transition-colors duration-500 group-hover:text-papel/75">
        {descricao}
      </span>
      <span className="mt-auto flex items-end justify-between gap-4 border-t border-linha pt-5 transition-colors duration-500 group-hover:border-papel/20">
        <span>
          <span className="block text-xs text-tinta-suave group-hover:text-papel/60">desde</span>
          <span className="font-[family-name:var(--font-display)] text-2xl font-bold">{formatKz(precoReferencia)}</span>
        </span>
        <span className="inline-flex items-center gap-1 text-sm text-tinta-suave group-hover:text-papel/70">
          <Clock className="size-4" aria-hidden /> {duracaoMin} min
        </span>
      </span>
      <span className="sr-only">Saber mais sobre {nome}</span>
    </Link>
  );
}
