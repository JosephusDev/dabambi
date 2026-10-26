import { ArrowRight, Clock } from "lucide-react";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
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
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="text-lg">
          <h3>{nome}</h3>
        </CardTitle>
        <CardDescription className="line-clamp-3">{descricao}</CardDescription>
      </CardHeader>
      <CardContent className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
        <span>
          Desde <strong>{formatKz(precoReferencia)}</strong>
        </span>
        <span className="inline-flex items-center gap-1 text-muted-foreground">
          <Clock className="size-4" aria-hidden /> {duracaoMin} min
        </span>
      </CardContent>
      <CardFooter>
        <Link
          href={`/servicos/${slug}`}
          className="inline-flex items-center gap-1 rounded-sm font-medium text-brand-blue underline-offset-4 hover:underline"
        >
          Saber mais <span className="sr-only">sobre {nome}</span>
          <ArrowRight className="size-4" aria-hidden />
        </Link>
      </CardFooter>
    </Card>
  );
}
