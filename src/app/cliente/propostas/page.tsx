import { ComingSoon } from "@/components/layout/coming-soon";

export const metadata = { title: "Propostas" };

export default function PropostasPage() {
  return (
    <ComingSoon
      title="Propostas"
      iteracao={3}
      descricao="Consulta, descarga em PDF e aceitação ou recusa das propostas."
    />
  );
}
