import { ComingSoon } from "@/components/layout/coming-soon";

export const metadata = { title: "Propostas" };

export default function ConsultorPropostasPage() {
  return (
    <ComingSoon
      title="Propostas"
      iteracao={3}
      descricao="Criação de propostas a partir dos serviços, com PDF e envio por e-mail."
    />
  );
}
