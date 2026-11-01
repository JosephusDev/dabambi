/**
 * Cabeçalho do site público: transparente sobre o topo da página; ao rolar ganha fundo,
 * desfoque e sombra (atributo posto por <CabecalhoRolagem>). Server Component sem sessão,
 * para as páginas poderem ser pré-renderizadas.
 */
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { getConteudoSite } from "@/server/site";
import { Logo } from "./logo";
import { MobileNav } from "./mobile-nav";
import { PUBLIC_NAV } from "./public-nav";
import { ThemeToggle } from "./theme-toggle";

export async function SiteHeader() {
  const { contactos: c } = await getConteudoSite();

  return (
    <header className="cabecalho-site sticky top-0 z-40">
      <a
        href="#conteudo"
        className="sr-only rounded-md bg-primary px-3 py-2 text-primary-foreground focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50"
      >
        Saltar para o conteúdo
      </a>
      <div className="contentor flex h-[4.5rem] items-center gap-4 md:h-20">
        <Logo height={40} eager className="md:[&_img]:h-[46px] md:[&_img]:w-auto" />

        <nav aria-label="Principal" className="mx-auto hidden items-center gap-1 lg:flex">
          {PUBLIC_NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="group relative px-4 py-2 text-[0.95rem] font-medium text-tinta/75 transition-colors hover:text-tinta"
            >
              {item.label}
              {/* Traço que cresce por baixo da ligação. */}
              <span
                aria-hidden
                className="absolute inset-x-4 bottom-1 h-0.5 origin-left scale-x-0 rounded-full bg-ouro transition-transform duration-300 group-hover:scale-x-100"
              />
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-1 lg:ml-0">
          <ThemeToggle />
          <Link
            href="/area-reservada"
            className="hidden px-3 py-2 text-[0.95rem] font-medium text-tinta/75 transition-colors hover:text-tinta sm:block"
          >
            Entrar
          </Link>
          <Link
            href="/cliente/marcar"
            className="group ml-1 hidden items-center gap-2 rounded-full bg-tinta py-2.5 pr-2.5 pl-5 text-sm font-semibold text-papel transition-colors hover:bg-azul hover:text-white sm:inline-flex dark:hover:text-noite"
          >
            Marcar reunião
            <span className="flex size-7 items-center justify-center rounded-full bg-ouro text-ouro-tinta transition-transform duration-300 group-hover:rotate-45">
              <ArrowUpRight className="size-4" aria-hidden />
            </span>
          </Link>
          <MobileNav telefone={c.telefones[0]} whatsapp={c.whatsapp} email={c.email} />
        </div>
      </div>
    </header>
  );
}
