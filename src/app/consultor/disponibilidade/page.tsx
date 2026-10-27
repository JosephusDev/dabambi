import { PageTitle } from "@/components/layout/app-shell";
import { AvailabilityEditor } from "@/components/scheduling/availability-editor";
import { requireConsultant } from "@/server/auth/session";
import { db } from "@/server/db/client";
import { getWeeklyAvailability } from "@/server/services/availability";

export const metadata = { title: "Disponibilidade" };

export default async function DisponibilidadePage() {
  const ctx = await requireConsultant();
  const semana = await getWeeklyAvailability(db, ctx.consultantId);

  return (
    <>
      <PageTitle
        title="Disponibilidade semanal"
        description="Os clientes só podem marcar dentro destes horários (hora de Luanda). As marcações já feitas não são alteradas."
      />
      <AvailabilityEditor inicial={semana} />
    </>
  );
}
