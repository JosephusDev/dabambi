import { ComingSoon } from "@/components/layout/coming-soon";

export const metadata = { title: "Pedidos" };

export default function PedidosPage() {
  return (
    <ComingSoon title="Pedidos" iteracao={3} descricao="Linha temporal de cada pedido, do recebido ao concluído." />
  );
}
