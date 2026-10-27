import { CalendarClock } from "lucide-react";
import Link from "next/link";
import { PageTitle } from "@/components/layout/app-shell";
import { AgendaLoader } from "@/components/scheduling/agenda-loader";
import { Button } from "@/components/ui/button";
import { COR_ESTADO_MARCACAO, ESTADO_MARCACAO_LABEL } from "@/lib/labels";
import { requireConsultant } from "@/server/auth/session";

export const metadata = { title: "Agenda" };

const LEGENDA = ["pendente", "confirmada", "reagendada", "concluida", "cancelada"] as const;

export default async function AgendaPage() {
  const ctx = await requireConsultant();
  return (
    <>
      <PageTitle
        title={`Agenda de ${ctx.name.split(" ")[0]}`}
        description="Clique numa marcação para confirmar, reagendar, cancelar ou registar o atendimento."
        actions={
          <Button variant="outline" asChild>
            <Link href="/consultor/disponibilidade">
              <CalendarClock aria-hidden /> Disponibilidade
            </Link>
          </Button>
        }
      />
      <ul className="mb-4 flex flex-wrap gap-4 text-sm" aria-label="Legenda das cores">
        {LEGENDA.map((estado) => (
          <li key={estado} className="flex items-center gap-2">
            <span className="size-3 rounded-sm" style={{ backgroundColor: COR_ESTADO_MARCACAO[estado] }} aria-hidden />
            {ESTADO_MARCACAO_LABEL[estado]}
          </li>
        ))}
      </ul>
      <AgendaLoader />
    </>
  );
}
