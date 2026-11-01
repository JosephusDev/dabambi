import type { Metadata } from "next";
import { PageHeader } from "@/components/public/page-header";
import { ServiceCard } from "@/components/public/service-card";
import { db } from "@/server/db/client";
import { listActiveServices } from "@/server/services/catalog";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Serviços",
  description:
    "Planos de negócio, legalização de empresas, contabilidade e fiscalidade, recursos humanos e formação no Uíge.",
};

export default async function ServicosPage() {
  const servicos = await listActiveServices(db);

  return (
    <>
      <PageHeader
        eyebrow="Serviços"
        title="Serviços com marcação online"
        description="Os preços indicados são valores de referência. Cada proposta é ajustada à dimensão e às necessidades da sua empresa."
      />
      <div className="contentor secao !pt-[clamp(2.5rem,2rem+3vw,4.5rem)]">
        {servicos.length === 0 ? (
          <p className="text-tinta-suave">Os serviços estarão disponíveis brevemente.</p>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {servicos.map((s, i) => (
              <li key={s.id} data-surgir style={{ "--atraso": i % 3 } as React.CSSProperties}>
                <ServiceCard {...s} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
