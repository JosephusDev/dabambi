import { SearchX } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main id="conteudo" className="flex flex-1 flex-col items-center justify-center gap-4 px-4 py-20 text-center">
      <SearchX className="size-12 text-brand" aria-hidden />
      <h1 className="text-3xl font-bold">Página não encontrada</h1>
      <p className="max-w-md text-muted-foreground">O endereço pode estar errado ou a página pode ter sido removida.</p>
      <div className="flex flex-wrap justify-center gap-3">
        <Button asChild>
          <Link href="/">Ir para o início</Link>
        </Button>
        <Button variant="outline" asChild>
          <Link href="/contactos">Contactar-nos</Link>
        </Button>
      </div>
    </main>
  );
}
