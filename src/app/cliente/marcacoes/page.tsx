import { ComingSoon } from "@/components/layout/coming-soon";

export const metadata = { title: "As minhas marcações" };

export default function MarcacoesPage() {
  return (
    <ComingSoon
      title="As minhas marcações"
      iteracao={2}
      descricao="Lista das suas reuniões com o estado de cada uma."
    />
  );
}
