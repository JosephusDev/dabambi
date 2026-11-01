/**
 * Rodapé: chamada final em tipografia grande, ligações e contactos, sobre azul-noite sólido.
 */
import { ArrowUpRight, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import Link from "next/link";
import { site } from "@/lib/site";
import { telHref, whatsappHref } from "@/lib/validations/site-content";
import { getConteudoSite } from "@/server/site";
import { Logo } from "./logo";
import { PUBLIC_NAV } from "./public-nav";

const CLIENTES = [
  { href: "/cliente/marcar", label: "Marcar reunião" },
  { href: "/area-reservada", label: "Área do cliente" },
  { href: "/registar", label: "Criar conta" },
  { href: "/privacidade", label: "Política de Privacidade" },
] as const;

export async function SiteFooter() {
  const ano = new Date().getFullYear();
  const { contactos: c } = await getConteudoSite();

  return (
    <footer className="mt-auto bg-noite text-white">
      <div className="contentor pt-[clamp(4rem,3rem+5vw,7rem)]">
        {/* Chamada final */}
        <div
          data-surgir
          className="flex flex-col gap-8 border-b border-white/15 pb-[clamp(3rem,2rem+4vw,5rem)] lg:flex-row lg:items-end lg:justify-between"
        >
          <p className="max-w-3xl texto-titulo text-balance">
            Pronto para pôr a sua empresa <span className="text-ouro">em ordem</span>?
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/cliente/marcar"
              className="group inline-flex h-14 items-center gap-3 rounded-full bg-ouro pr-2 pl-7 font-semibold text-ouro-tinta"
            >
              Marcar reunião
              <span className="flex size-10 items-center justify-center rounded-full bg-ouro-tinta text-ouro transition-transform duration-300 group-hover:rotate-45">
                <ArrowUpRight className="size-5" aria-hidden />
              </span>
            </Link>
            <a
              href={whatsappHref(c.whatsapp)}
              target="_blank"
              rel="noopener"
              className="inline-flex h-14 items-center gap-2 rounded-full border border-white/25 px-7 font-semibold transition-colors hover:bg-white hover:text-noite"
            >
              <MessageCircle className="size-5" aria-hidden /> WhatsApp
              <span className="sr-only">(abre numa nova janela)</span>
            </a>
          </div>
        </div>

        <div className="grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1.4fr]">
          <div>
            <Logo tone="light" height={48} />
            <p className="mt-5 max-w-xs text-sm leading-relaxed text-white/70">
              Consultoria empresarial no Uíge: da contabilidade à legalização da sua empresa, com software de gestão
              licenciado pela AGT.
            </p>
            {c.nif ? <p className="mt-3 text-xs text-white/50">NIF {c.nif}</p> : null}
          </div>

          <nav aria-label="Rodapé">
            <p className="texto-etiqueta text-ouro">Empresa</p>
            <ul className="mt-5 space-y-3 text-sm">
              {PUBLIC_NAV.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="text-white/75 transition-colors hover:text-white">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <p className="texto-etiqueta text-ouro">Clientes</p>
            <ul className="mt-5 space-y-3 text-sm">
              {CLIENTES.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="text-white/75 transition-colors hover:text-white">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <address className="space-y-3 text-sm not-italic">
            <p className="texto-etiqueta text-ouro">Contactos</p>
            <p className="flex gap-3 pt-2 text-white/75">
              <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden />
              <span>
                {c.morada}
                {c.referencia ? <span className="block text-white/55">{c.referencia}</span> : null}
              </span>
            </p>
            {c.telefones.map((t) => (
              <p key={t}>
                <a href={telHref(t)} className="flex items-center gap-3 text-white/75 hover:text-white">
                  <Phone className="size-4" aria-hidden /> {t}
                </a>
              </p>
            ))}
            <p>
              <a href={`mailto:${c.email}`} className="flex items-center gap-3 text-white/75 hover:text-white">
                <Mail className="size-4" aria-hidden /> {c.email}
              </a>
            </p>
          </address>
        </div>
      </div>
      <div className="border-t border-white/10">
        <p className="contentor py-6 text-xs text-white/55">
          © {ano} {site.name}. Dados pessoais tratados nos termos da Lei n.º 22/11.
        </p>
      </div>
    </footer>
  );
}
