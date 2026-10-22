import { ComingSoon } from "@/components/layout/coming-soon";

export const metadata = { title: "Marcações" };

export default function AdminMarcacoesPage() {
  return (
    <ComingSoon
      title="Marcações"
      iteracao={2}
      descricao="Todas as marcações, com filtros por estado, consultor e data."
    />
  );
}
