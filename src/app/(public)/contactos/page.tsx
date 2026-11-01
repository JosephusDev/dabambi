import { Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import type { Metadata } from "next";
import { ContactForm } from "@/components/public/contact-form";
import { PageHeader } from "@/components/public/page-header";
import { telHref, whatsappHref } from "@/lib/validations/site-content";
import { getConteudoSite } from "@/server/site";

export const metadata: Metadata = {
  title: "Contactos",
  description: "Fale com a Dabambi Consultoria no Uíge: telefone, WhatsApp, e-mail ou formulário de contacto.",
};

export const revalidate = 3600;

export default async function ContactosPage() {
  const { contactos: c } = await getConteudoSite();
  return (
    <>
      <PageHeader
        eyebrow="Contactos"
        title="Fale connosco"
        description="Ligue, envie uma mensagem pelo WhatsApp ou preencha o formulário. Respondemos em até um dia útil."
      />
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-14 lg:grid-cols-[1fr_1.4fr]">
        <address className="space-y-4 not-italic">
          <a
            href={whatsappHref(c.whatsapp)}
            target="_blank"
            rel="noopener"
            className="flex items-center gap-4 rounded-2xl bg-brand-blue-surface p-5 text-white transition hover:opacity-95"
          >
            <span className="flex size-11 items-center justify-center rounded-xl bg-white/15">
              <MessageCircle className="size-5" aria-hidden />
            </span>
            <span>
              <strong className="block">WhatsApp</strong>
              <span className="text-sm text-white/85">Resposta mais rápida</span>
              <span className="sr-only"> (abre numa nova janela)</span>
            </span>
          </a>
          <div className="space-y-5 rounded-2xl border bg-card p-6 text-sm">
            <p className="flex gap-3">
              <MapPin className="mt-0.5 size-5 shrink-0 text-brand-blue" aria-hidden />
              <span>
                <strong className="block">{c.morada}</strong>
                {c.referencia ? <span className="text-muted-foreground">{c.referencia}</span> : null}
                {c.mapaUrl ? (
                  <a
                    href={c.mapaUrl}
                    target="_blank"
                    rel="noopener"
                    className="mt-1 block font-medium text-brand-blue hover:underline"
                  >
                    Abrir no mapa<span className="sr-only"> (abre numa nova janela)</span>
                  </a>
                ) : null}
              </span>
            </p>
            <p className="flex gap-3">
              <Phone className="mt-0.5 size-5 shrink-0 text-brand-blue" aria-hidden />
              <span className="flex flex-col">
                {c.telefones.map((t) => (
                  <a key={t} href={telHref(t)} className="font-medium hover:underline">
                    {t}
                  </a>
                ))}
              </span>
            </p>
            <p className="flex gap-3">
              <Mail className="mt-0.5 size-5 shrink-0 text-brand-blue" aria-hidden />
              <a href={`mailto:${c.email}`} className="font-medium hover:underline">
                {c.email}
              </a>
            </p>
            <p className="flex gap-3">
              <Clock className="mt-0.5 size-5 shrink-0 text-brand-blue" aria-hidden />
              <span>{c.horario}</span>
            </p>
          </div>
        </address>
        <section aria-labelledby="form-titulo" className="relative rounded-3xl border bg-card p-6 sm:p-8">
          <h2 id="form-titulo" className="text-xl font-semibold">
            Envie-nos uma mensagem
          </h2>
          <p className="mt-1 mb-6 text-sm text-muted-foreground">Os campos assinalados são obrigatórios.</p>
          <ContactForm />
        </section>
      </div>
    </>
  );
}
