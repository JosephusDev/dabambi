"use client";

/**
 * Menu do site público em ecrãs pequenos: painel em ecrã inteiro (azul-noite), com as
 * ligações grandes a entrar uma a uma e os contactos rápidos no fundo.
 * O painel é renderizado fora de `.site` (portal), por isso usa as cores da marca directamente.
 */
import { ArrowUpRight, Mail, Menu, MessageCircle, Phone } from "lucide-react";
import Link from "next/link";
import { type CSSProperties, useState } from "react";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { telHref, whatsappHref } from "@/lib/validations/site-content";
import { PUBLIC_NAV } from "./public-nav";

export function MobileNav({ telefone, whatsapp, email }: { telefone?: string; whatsapp: string; email: string }) {
  const [open, setOpen] = useState(false);
  const fechar = () => setOpen(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button
          type="button"
          className="ml-1 flex size-11 items-center justify-center rounded-full bg-tinta text-papel lg:hidden"
          aria-label="Abrir menu"
        >
          <Menu className="size-5" aria-hidden />
        </button>
      </SheetTrigger>
      <SheetContent
        side="right"
        className="w-full border-none bg-noite p-0 text-white sm:max-w-md [&>button]:top-6 [&>button]:right-5 [&>button]:text-white"
      >
        <SheetTitle className="sr-only">Menu</SheetTitle>
        <SheetDescription className="sr-only">Navegação do site</SheetDescription>
        <div className="flex h-full flex-col px-6 pt-20 pb-8">
          <nav aria-label="Principal (telemóvel)">
            <ul className="space-y-1">
              {[{ href: "/", label: "Início" }, ...PUBLIC_NAV].map((item, i) => (
                <li key={item.href} className="animate-entrar" style={{ "--atraso": i + 1 } as CSSProperties}>
                  <Link
                    href={item.href}
                    onClick={fechar}
                    className="group flex items-center justify-between border-b border-white/10 py-4 font-[family-name:var(--font-display)] text-3xl font-semibold tracking-tight"
                  >
                    {item.label}
                    <ArrowUpRight
                      className="size-6 text-[#f5a623] transition-transform group-hover:rotate-45"
                      aria-hidden
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="mt-8 grid animate-entrar gap-3" style={{ "--atraso": 7 } as CSSProperties}>
            <Link
              href="/cliente/marcar"
              onClick={fechar}
              className="flex h-14 items-center justify-center rounded-full bg-[#f5a623] font-semibold text-[#1a1203]"
            >
              Marcar reunião
            </Link>
            <Link
              href="/area-reservada"
              onClick={fechar}
              className="flex h-14 items-center justify-center rounded-full border border-white/25 font-semibold"
            >
              Área do cliente
            </Link>
          </div>

          <div className="mt-auto space-y-3 pt-8 text-sm text-white/80">
            {telefone ? (
              <a href={telHref(telefone)} className="flex items-center gap-3 hover:text-white">
                <Phone className="size-4 text-[#f5a623]" aria-hidden /> {telefone}
              </a>
            ) : null}
            <a
              href={whatsappHref(whatsapp)}
              target="_blank"
              rel="noopener"
              className="flex items-center gap-3 hover:text-white"
            >
              <MessageCircle className="size-4 text-[#f5a623]" aria-hidden /> WhatsApp
              <span className="sr-only">(abre numa nova janela)</span>
            </a>
            <a href={`mailto:${email}`} className="flex items-center gap-3 hover:text-white">
              <Mail className="size-4 text-[#f5a623]" aria-hidden /> {email}
            </a>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
