import { ComingSoon } from "@/components/layout/coming-soon";

export const metadata = { title: "Marcar reunião" };

export default function MarcarPage() {
  return (
    <ComingSoon
      title="Marcar reunião"
      iteracao={2}
      descricao="Assistente em passos: serviço, consultor, data, horário e confirmação."
    />
  );
}
