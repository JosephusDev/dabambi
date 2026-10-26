import { Check } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import { PageHeader } from "@/components/public/page-header";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Sobre nós",
  description: "Conheça a Dabambi Consultoria Empresarial: missão, visão e valores de uma consultoria do Uíge.",
};

const VALORES = [
  {
    titulo: "Proximidade",
    texto: "Conhecemos a realidade das empresas do Uíge e falamos a linguagem de quem empreende.",
  },
  { titulo: "Rigor", texto: "Cumprimos a legislação angolana e entregamos trabalho verificável." },
  { titulo: "Confidencialidade", texto: "Os dados dos clientes são tratados com segurança e sigilo." },
  { titulo: "Compromisso", texto: "Acompanhamos cada pedido até ao fim, com prazos claros." },
] as const;

export default function SobrePage() {
  return (
    <>
      <PageHeader
        eyebrow="Sobre nós"
        title="Uma consultoria do Uíge, para as empresas do Uíge."
        description="Apoiamos empresas, cooperativas e empreendedores a organizar as contas, cumprir as obrigações fiscais e crescer com segurança."
      />

      <section className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 lg:grid-cols-2">
        <div className="overflow-hidden rounded-3xl border shadow-xl">
          <Image
            src="/images/folheto-servicos.jpg"
            alt="Folheto da Dabambi Consultoria com os serviços prestados e o software de gestão licenciado pela AGT."
            width={1080}
            height={720}
            sizes="(min-width: 1024px) 600px, 100vw"
            className="h-auto w-full"
          />
        </div>
        <div className="space-y-8">
          <div>
            <h2 className="text-2xl font-bold">Missão</h2>
            <p className="mt-2 text-muted-foreground">
              Apoiar a criação, organização e crescimento de negócios sustentáveis na província do Uíge, com consultoria
              prática em contabilidade, impostos, legalização, gestão, recursos humanos e formação.
            </p>
          </div>
          <div>
            <h2 className="text-2xl font-bold">Visão</h2>
            <p className="mt-2 text-muted-foreground">
              Ser a consultoria de referência no Norte de Angola, reconhecida pela proximidade, pela qualidade técnica e
              pelas ferramentas digitais que simplificam a vida dos clientes.
            </p>
          </div>
          <ul className="grid gap-2 text-sm sm:grid-cols-2">
            {[
              "Software licenciado pela AGT",
              `NIF ${site.nif}`,
              "Formação com estágio profissional",
              site.contactos.referencia,
            ].map((t) => (
              <li key={t} className="flex items-center gap-2">
                <Check className="size-4 text-brand-blue" aria-hidden /> {t}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="valores" className="bg-muted/40">
        <div className="mx-auto max-w-7xl px-4 py-16">
          <h2 id="valores" className="text-3xl font-bold tracking-tight">
            Os nossos valores
          </h2>
          <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {VALORES.map((v, i) => (
              <li key={v.titulo} className="rounded-3xl border bg-card p-6">
                <span className="text-sm font-bold text-primary-foreground">
                  <span className="inline-flex size-8 items-center justify-center rounded-full bg-primary">
                    {i + 1}
                  </span>
                </span>
                <h3 className="mt-4 font-semibold">{v.titulo}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{v.texto}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
