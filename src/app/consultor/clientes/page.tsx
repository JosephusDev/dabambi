import { ClientsTable } from "@/components/clients/clients-table";
import { DataTablePagination } from "@/components/data-table/data-table-pagination";
import { DataTableToolbar } from "@/components/data-table/data-table-toolbar";
import { PageTitle } from "@/components/layout/app-shell";
import { requireConsultant } from "@/server/auth/session";
import { db } from "@/server/db/client";
import { listClients } from "@/server/services/clients";

export const metadata = { title: "Clientes" };

export default async function ConsultorClientesPage({ searchParams }: PageProps<"/consultor/clientes">) {
  await requireConsultant();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : undefined;
  const page = Math.max(1, Number(sp.pagina) || 1);
  const { rows, total, pageCount } = await listClients(db, { q, page });

  return (
    <>
      <PageTitle title="Clientes" description="Consulte a ficha e o histórico dos clientes antes das reuniões." />
      <DataTableToolbar placeholder="Pesquisar clientes…" />
      <ClientsTable data={rows} basePath="/consultor/clientes" />
      <DataTablePagination page={page} pageCount={pageCount} total={total} />
    </>
  );
}
