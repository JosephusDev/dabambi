import { parseEstadoPedido, StaffRequests } from "@/components/requests/staff-requests";
import { requireRole, requireStaff } from "@/server/auth/session";

export const metadata = { title: "Pedidos" };

export default async function AdminPedidosPage({ searchParams }: PageProps<"/admin/pedidos">) {
  await requireRole("admin");
  const ctx = await requireStaff();
  const { estado } = await searchParams;
  return <StaffRequests ctx={ctx} base="/admin/pedidos" estado={parseEstadoPedido(estado)} />;
}
