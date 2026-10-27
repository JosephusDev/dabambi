import { PageTitle } from "@/components/layout/app-shell";
import { BookingWizard } from "@/components/scheduling/booking-wizard";
import { requireClient } from "@/server/auth/session";
import { db } from "@/server/db/client";
import { listActiveServices, listBookableConsultants } from "@/server/services/catalog";

export const metadata = { title: "Marcar reunião" };

export default async function MarcarPage({ searchParams }: PageProps<"/cliente/marcar">) {
  await requireClient();
  const [{ servico }, servicos, consultores] = await Promise.all([
    searchParams,
    listActiveServices(db),
    listBookableConsultants(db),
  ]);

  return (
    <>
      <PageTitle title="Marcar reunião" description="Em cinco passos rápidos. Só verá horários realmente livres." />
      <BookingWizard
        servicos={servicos}
        consultores={consultores}
        servicoInicial={typeof servico === "string" ? servico : undefined}
      />
    </>
  );
}
