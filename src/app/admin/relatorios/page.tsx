import { ComingSoon } from "@/components/layout/coming-soon";

export const metadata = { title: "Relatórios" };

export default function RelatoriosPage() {
  return (
    <ComingSoon
      title="Relatórios"
      iteracao={4}
      descricao="Relatórios por intervalo de datas, exportáveis em PDF e Excel."
    />
  );
}
