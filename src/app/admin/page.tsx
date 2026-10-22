import { ComingSoon } from "@/components/layout/coming-soon";

export const metadata = { title: "Painel" };

export default function AdminPainelPage() {
  return (
    <ComingSoon
      title="Painel"
      iteracao={4}
      descricao="Indicadores, evolução mensal e marcações por serviço e por consultor."
    />
  );
}
