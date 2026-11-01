/**
 * Cabeçalho do site público: barra de contactos + navegação.
 * Server Component sem sessão, para as páginas poderem ser pré-renderizadas; os contactos vêm
 * do conteúdo editável (em cache).
 */
import { Mail, MapPin, Phone } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { telHref } from "@/lib/validations/site-content";
import { getConteudoSite } from "@/server/site";
import { Logo } from "./logo";
import { MobileNav } from "./mobile-nav";
import { PUBLIC_NAV } from "./public-nav";
import { ThemeToggle } from "./theme-toggle";

export async function SiteHeader() {
  const { contactos: c } = await getConteudoSite();
  const telefone = c.telefones[0];
  return (
    <header className="sticky top-0 z-40">
      <a
        href="#conteudo"
        className="sr-only rounded-md bg-primary px-3 py-2 text-primary-foreground focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50"
      >
        Saltar para o conteúdo
      </a>

      {/* Barra de contactos: num negócio local, telefone e morada são o que mais se procura. */}
      <div className="hidden bg-navy text-navy-foreground md:block">
        <div className="mx-auto flex h-9 max-w-7xl items-center gap-6 px-4 text-xs">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="size-3.5 text-primary" aria-hidden />
            {c.referencia ? `${c.morada} · ${c.referencia}` : c.morada}
          </span>
          {telefone ? (
            <a href={telHref(telefone)} className="ml-auto inline-flex items-center gap-1.5 hover:underline">
              <Phone className="size-3.5 text-primary" aria-hidden />
              {telefone}
            </a>
          ) : null}
          <a href={`mailto:${c.email}`} className="inline-flex items-center gap-1.5 hover:underline">
            <Mail className="size-3.5 text-primary" aria-hidden />
            {c.email}
          </a>
        </div>
      </div>

      <div className="cabecalho-site border-b border-transparent bg-background/95 backdrop-blur-md transition-shadow duration-300 supports-[backdrop-filter]:bg-background/80">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 md:h-20">
          <Logo height={44} eager className="md:[&_img]:h-[52px] md:[&_img]:w-auto" />
          <nav aria-label="Principal" className="ml-8 hidden items-center gap-1 lg:flex">
            {PUBLIC_NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="group relative px-4 py-2 text-sm font-medium text-foreground/80 transition-colors hover:text-foreground"
              >
                {item.label}
                {/* Traço amarelo que cresce por baixo da ligação. */}
                <span
                  aria-hidden
                  className="absolute inset-x-4 bottom-0.5 h-0.5 origin-left scale-x-0 bg-primary transition-transform duration-300 group-hover:scale-x-100"
                />
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-1.5">
            <ThemeToggle />
            <Button variant="ghost" asChild className="hidden rounded-full sm:inline-flex">
              <Link href="/area-reservada">Área do cliente</Link>
            </Button>
            <Button asChild className="hidden rounded-full px-5 sm:inline-flex">
              <Link href="/cliente/marcar">Marcar reunião</Link>
            </Button>
            <MobileNav telefone={telefone} whatsapp={c.whatsapp} />
          </div>
        </div>
      </div>
    </header>
  );
}
