"use client";

/**
 * Erro inesperado numa página. Não mostra detalhes técnicos ao utilizador (OWASP A05);
 * o `digest` permite localizar o erro nos logs da Vercel.
 */
import { TriangleAlert } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main id="conteudo" className="flex flex-1 flex-col items-center justify-center gap-4 px-4 py-20 text-center">
      <TriangleAlert className="size-12 text-destructive" aria-hidden />
      <h1 className="text-2xl font-bold">Ocorreu um erro inesperado</h1>
      <p className="max-w-md text-muted-foreground">
        Pedimos desculpa. Tente novamente; se o problema persistir, contacte-nos.
        {error.digest ? <span className="mt-2 block text-xs">Referência: {error.digest}</span> : null}
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <Button onClick={reset}>Tentar novamente</Button>
        <Button variant="outline" asChild>
          <Link href="/">Ir para o início</Link>
        </Button>
      </div>
    </main>
  );
}
