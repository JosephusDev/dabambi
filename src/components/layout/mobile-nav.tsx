"use client";

/**
 * Menu do site público em ecrãs pequenos (Sheet lateral), com contactos rápidos.
 */
import { Menu, MessageCircle, Phone } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { telHref, whatsappHref } from "@/lib/validations/site-content";
import { PUBLIC_NAV } from "./public-nav";

export function MobileNav({ telefone, whatsapp }: { telefone?: string; whatsapp: string }) {
  const [open, setOpen] = useState(false);
  const fechar = () => setOpen(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Abrir menu">
          <Menu className="size-5" aria-hidden />
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-80">
        <SheetHeader>
          <SheetTitle>Menu</SheetTitle>
          <SheetDescription className="sr-only">Navegação do site</SheetDescription>
        </SheetHeader>
        <nav aria-label="Principal (telemóvel)" className="flex flex-col gap-1 px-4">
          {PUBLIC_NAV.map((item) => (
            <Button
              key={item.href}
              variant="ghost"
              size="lg"
              className="justify-start text-base"
              asChild
              onClick={fechar}
            >
              <Link href={item.href}>{item.label}</Link>
            </Button>
          ))}
          <div className="my-3 border-t" />
          <Button size="lg" asChild onClick={fechar}>
            <Link href="/cliente/marcar">Marcar reunião</Link>
          </Button>
          <Button size="lg" variant="outline" asChild onClick={fechar}>
            <Link href="/area-reservada">Área do cliente</Link>
          </Button>
          <div className="mt-6 space-y-3 text-sm">
            {telefone ? (
              <a href={telHref(telefone)} className="flex items-center gap-2">
                <Phone className="size-4 text-brand-blue" aria-hidden /> {telefone}
              </a>
            ) : null}
            <a href={whatsappHref(whatsapp)} target="_blank" rel="noopener" className="flex items-center gap-2">
              <MessageCircle className="size-4 text-brand-blue" aria-hidden /> WhatsApp
              <span className="sr-only">(abre numa nova janela)</span>
            </a>
          </div>
        </nav>
      </SheetContent>
    </Sheet>
  );
}
