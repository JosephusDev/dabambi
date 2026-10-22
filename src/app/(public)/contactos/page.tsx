import { Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import type { Metadata } from "next";
import { ContactForm } from "@/components/public/contact-form";
import { PageHeader } from "@/components/public/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contactos",
  description: "Fale com a Dabambi Consultoria no Uíge: telefone, WhatsApp, e-mail ou formulário de contacto.",
};

export default function ContactosPage() {
  const c = site.contactos;
  return (
    <>
      <PageHeader title="Contactos" description="Responderemos em até um dia útil." />
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 lg:grid-cols-[1fr_1.4fr]">
        <Card>
          <CardHeader>
            <CardTitle>
              <h2>Onde estamos</h2>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-4 text-sm">
              <li className="flex gap-3">
                <MapPin className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
                <span>{c.morada}</span>
              </li>
              <li className="flex gap-3">
                <Phone className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
                <a href={c.telefoneHref} className="underline-offset-4 hover:underline">
                  {c.telefone}
                </a>
              </li>
              <li className="flex gap-3">
                <MessageCircle className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
                <a href={c.whatsappHref} className="underline-offset-4 hover:underline" rel="noopener" target="_blank">
                  WhatsApp<span className="sr-only"> (abre numa nova janela)</span>
                </a>
              </li>
              <li className="flex gap-3">
                <Mail className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
                <a href={`mailto:${c.email}`} className="underline-offset-4 hover:underline">
                  {c.email}
                </a>
              </li>
              <li className="flex gap-3">
                <Clock className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
                <span>{c.horario}</span>
              </li>
            </ul>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>
              <h2>Envie-nos uma mensagem</h2>
            </CardTitle>
          </CardHeader>
          <CardContent className="relative">
            <ContactForm />
          </CardContent>
        </Card>
      </div>
    </>
  );
}
