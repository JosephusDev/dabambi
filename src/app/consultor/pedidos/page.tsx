import { parseEstadoPedido, StaffRequests } from "@/components/requests/staff-requests";
import { requireStaff } from "@/server/auth/session";

export const metadata = { title: "Pedidos" };

export default async function ConsultorPedidosPage({ searchParams }: PageProps<"/consultor/pedidos">) {
  const ctx = await requireStaff();
  const { estado } = await searchParams;
  return <StaffRequests ctx={ctx} base="/consultor/pedidos" estado={parseEstadoPedido(estado)} />;
}
