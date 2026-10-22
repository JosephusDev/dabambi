import { ComingSoon } from "@/components/layout/coming-soon";

export const metadata = { title: "Agenda" };

export default function AgendaPage() {
  return (
    <ComingSoon
      title="Agenda"
      iteracao={2}
      descricao="Calendário com as marcações e as acções confirmar, reagendar e cancelar."
    />
  );
}
