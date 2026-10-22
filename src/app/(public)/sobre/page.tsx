import type { Metadata } from "next";
import { PageHeader } from "@/components/public/page-header";

export const metadata: Metadata = {
  title: "Sobre nós",
  description: "Conheça a Dabambi Consultoria: missão, visão e valores de uma consultoria empresarial do Uíge.",
};

const VALORES = [
  {
    titulo: "Proximidade",
    texto: "Conhecemos a realidade das empresas do Uíge e falamos a linguagem de quem empreende.",
  },
  { titulo: "Rigor", texto: "Cumprimos a legislação angolana e entregamos trabalho verificável." },
  { titulo: "Confidencialidade", texto: "Os dados e documentos dos clientes são tratados com segurança e sigilo." },
  { titulo: "Compromisso", texto: "Acompanhamos cada pedido até ao fim, com prazos claros." },
] as const;

export default function SobrePage() {
  return (
    <>
      <PageHeader
        title="Sobre a Dabambi Consultoria"
        description="Uma consultoria empresarial na cidade do Uíge, ao serviço de empresas, cooperativas e empreendedores."
      />
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 md:grid-cols-2">
        <section aria-labelledby="missao">
          <h2 id="missao" className="text-xl font-semibold">
            Missão
          </h2>
          <p className="mt-2 text-muted-foreground">
            Apoiar a criação, organização e crescimento de negócios sustentáveis na província do Uíge, através de
            consultoria prática em gestão, legalização, contabilidade, fiscalidade, recursos humanos e formação.
          </p>
          <h2 className="mt-8 text-xl font-semibold">Visão</h2>
          <p className="mt-2 text-muted-foreground">
            Ser a consultoria de referência no Norte de Angola, reconhecida pela proximidade, pela qualidade técnica e
            pela utilização de ferramentas digitais que simplificam a vida dos clientes.
          </p>
        </section>
        <section aria-labelledby="valores">
          <h2 id="valores" className="text-xl font-semibold">
            Valores
          </h2>
          <ul className="mt-4 grid gap-4">
            {VALORES.map((v) => (
              <li key={v.titulo} className="rounded-lg border p-4">
                <h3 className="font-semibold text-brand">{v.titulo}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{v.texto}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
