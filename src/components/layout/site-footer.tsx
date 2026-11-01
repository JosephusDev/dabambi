/**
 * Rodapé institucional em azul-escuro da marca, com o logótipo na versão clara.
 */
import { Mail, MapPin, Phone } from "lucide-react";
import Link from "next/link";
import { site } from "@/lib/site";
import { telHref } from "@/lib/validations/site-content";
import { getConteudoSite } from "@/server/site";
import { Logo } from "./logo";
import { PUBLIC_NAV } from "./public-nav";

export async function SiteFooter() {
  const ano = new Date().getFullYear();
  const { contactos: c } = await getConteudoSite();

  return (
    <footer className="mt-auto bg-navy text-navy-foreground">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
        <div>
          <Logo tone="light" height={52} />
          <p className="mt-4 max-w-xs text-sm leading-relaxed opacity-85">
            Consultoria empresarial no Uíge: da contabilidade à legalização da sua empresa, com software de gestão
            licenciado pela AGT.
          </p>
          {c.nif ? <p className="mt-3 text-xs opacity-75">NIF {c.nif}</p> : null}
        </div>

        <nav aria-label="Rodapé">
          <p className="text-sm font-semibold tracking-wide text-primary uppercase">Empresa</p>
          <ul className="mt-4 space-y-2 text-sm">
            {PUBLIC_NAV.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="opacity-85 hover:underline hover:opacity-100">
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/privacidade" className="opacity-85 hover:underline hover:opacity-100">
                Política de Privacidade
              </Link>
            </li>
          </ul>
        </nav>

        <div>
          <p className="text-sm font-semibold tracking-wide text-primary uppercase">Clientes</p>
          <ul className="mt-4 space-y-2 text-sm">
            <li>
              <Link href="/cliente/marcar" className="opacity-85 hover:underline hover:opacity-100">
                Marcar reunião
              </Link>
            </li>
            <li>
              <Link href="/area-reservada" className="opacity-85 hover:underline hover:opacity-100">
                Área do cliente
              </Link>
            </li>
            <li>
              <Link href="/registar" className="opacity-85 hover:underline hover:opacity-100">
                Criar conta
              </Link>
            </li>
          </ul>
        </div>

        <address className="space-y-3 text-sm not-italic">
          <p className="text-sm font-semibold tracking-wide text-primary uppercase">Contactos</p>
          <p className="flex gap-2 opacity-85">
            <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>
              {c.morada}
              {c.referencia ? (
                <>
                  <br />
                  {c.referencia}
                </>
              ) : null}
            </span>
          </p>
          {c.telefones.map((t) => (
            <p key={t}>
              <a href={telHref(t)} className="flex items-center gap-2 opacity-85 hover:underline hover:opacity-100">
                <Phone className="size-4" aria-hidden /> {t}
              </a>
            </p>
          ))}
          <p>
            <a
              href={`mailto:${c.email}`}
              className="flex items-center gap-2 opacity-85 hover:underline hover:opacity-100"
            >
              <Mail className="size-4" aria-hidden /> {c.email}
            </a>
          </p>
        </address>
      </div>
      <div className="border-t border-white/15">
        <p className="mx-auto max-w-7xl px-4 py-5 text-xs opacity-75">
          © {ano} {site.name}. Dados pessoais tratados nos termos da Lei n.º 22/11.
        </p>
      </div>
    </footer>
  );
}
