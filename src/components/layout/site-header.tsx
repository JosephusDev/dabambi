/**
 * Cabeçalho do site público. Server Component estático (não lê a sessão),
 * para que as páginas institucionais possam ser pré-renderizadas.
 */
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Logo } from "./logo";
import { MobileNav } from "./mobile-nav";
import { PUBLIC_NAV } from "./public-nav";
import { ThemeToggle } from "./theme-toggle";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <a
        href="#conteudo"
        className="sr-only rounded-md bg-primary px-3 py-2 text-primary-foreground focus:not-sr-only focus:absolute focus:top-2 focus:left-2"
      >
        Saltar para o conteúdo
      </a>
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4">
        <Logo />
        <nav aria-label="Principal" className="ml-6 hidden items-center gap-1 md:flex">
          {PUBLIC_NAV.map((item) => (
            <Button key={item.href} variant="ghost" asChild>
              <Link href={item.href}>{item.label}</Link>
            </Button>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1">
          <ThemeToggle />
          <Button variant="ghost" asChild className="hidden sm:inline-flex">
            <Link href="/area-reservada">Entrar</Link>
          </Button>
          <Button asChild className="hidden sm:inline-flex">
            <Link href="/cliente/marcar">Marcar reunião</Link>
          </Button>
          <MobileNav />
        </div>
      </div>
    </header>
  );
}
