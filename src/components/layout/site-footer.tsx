/**
 * Rodapé institucional em azul-escuro (#14213D) com texto claro (contraste 13:1).
 */
import Link from "next/link";
import { site } from "@/lib/site";
import { PUBLIC_NAV } from "./public-nav";

export function SiteFooter() {
  const ano = new Date().getFullYear();

  return (
    <footer className="mt-auto bg-navy text-navy-foreground">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-3">
        <div>
          <p className="text-lg font-semibold">{site.name}</p>
          <p className="mt-2 text-sm opacity-90">
            Consultoria empresarial ao serviço das empresas e empreendedores do Uíge.
          </p>
        </div>
        <nav aria-label="Rodapé">
          <p className="font-semibold">Navegação</p>
          <ul className="mt-2 space-y-1 text-sm">
            {PUBLIC_NAV.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="underline-offset-4 hover:underline">
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/privacidade" className="underline-offset-4 hover:underline">
                Política de Privacidade
              </Link>
            </li>
          </ul>
        </nav>
        <address className="text-sm not-italic">
          <p className="font-semibold">Contactos</p>
          <p className="mt-2">{site.contactos.morada}</p>
          <p>
            <a href={site.contactos.telefoneHref} className="underline-offset-4 hover:underline">
              {site.contactos.telefone}
            </a>
          </p>
          <p>
            <a href={`mailto:${site.contactos.email}`} className="underline-offset-4 hover:underline">
              {site.contactos.email}
            </a>
          </p>
          <p className="opacity-90">{site.contactos.horario}</p>
        </address>
      </div>
      <div className="border-t border-white/15">
        <p className="mx-auto max-w-6xl px-4 py-4 text-xs opacity-90">
          © {ano} {site.name}. Dados pessoais tratados nos termos da Lei n.º 22/11.
        </p>
      </div>
    </footer>
  );
}
