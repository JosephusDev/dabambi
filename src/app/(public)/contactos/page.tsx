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
      <div className="contentor grid gap-6 pt-[clamp(2.5rem,2rem+3vw,4.5rem)] pb-[clamp(4rem,3rem+5vw,8rem)] lg:grid-cols-[1fr_1.4fr]">
        <address data-surgir="esquerda" className="space-y-4 not-italic">
          <a
            href={whatsappHref(c.whatsapp)}
            target="_blank"
            rel="noopener"
            className="group flex items-center gap-4 rounded-[2rem] bg-ouro p-6 text-ouro-tinta transition-colors hover:bg-tinta hover:text-papel"
          >
            <span className="flex size-12 items-center justify-center rounded-full bg-ouro-tinta/10 group-hover:bg-papel/15">
              <MessageCircle className="size-5" aria-hidden />
            </span>
            <span>
              <strong className="block">WhatsApp</strong>
              <span className="text-sm opacity-75">Resposta mais rápida</span>
              <span className="sr-only"> (abre numa nova janela)</span>
            </span>
          </a>
          <div className="space-y-6 rounded-[2rem] border border-linha bg-card p-7 text-sm">
            <p className="flex gap-3">
              <MapPin className="mt-0.5 size-5 shrink-0 text-azul" aria-hidden />
              <span>
                <strong className="block">{c.morada}</strong>
                {c.referencia ? <span className="text-tinta-suave">{c.referencia}</span> : null}
                {c.mapaUrl ? (
                  <a
                    href={c.mapaUrl}
                    target="_blank"
                    rel="noopener"
                    className="mt-1 block font-medium text-azul hover:underline"
                  >
                    Abrir no mapa<span className="sr-only"> (abre numa nova janela)</span>
                  </a>
                ) : null}
              </span>
            </p>
            <p className="flex gap-3">
              <Phone className="mt-0.5 size-5 shrink-0 text-azul" aria-hidden />
              <span className="flex flex-col">
                {c.telefones.map((t) => (
                  <a key={t} href={telHref(t)} className="font-medium hover:underline">
                    {t}
                  </a>
                ))}
              </span>
            </p>
            <p className="flex gap-3">
              <Mail className="mt-0.5 size-5 shrink-0 text-azul" aria-hidden />
              <a href={`mailto:${c.email}`} className="font-medium hover:underline">
                {c.email}
              </a>
            </p>
            <p className="flex gap-3">
              <Clock className="mt-0.5 size-5 shrink-0 text-azul" aria-hidden />
              <span>{c.horario}</span>
            </p>
          </div>
        </address>
        <section
          data-surgir="direita"
          aria-labelledby="form-titulo"
          className="relative rounded-[2rem] border border-linha bg-card p-7 sm:p-10"
        >
          <h2 id="form-titulo" className="texto-subtitulo">
            Envie-nos uma mensagem
          </h2>
          <p className="mt-1 mb-6 text-sm text-tinta-suave">Os campos assinalados são obrigatórios.</p>
          <ContactForm />
        </section>
      </div>
    </>
  );
}
