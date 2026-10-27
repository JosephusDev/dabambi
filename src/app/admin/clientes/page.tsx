import { NewClientDialog } from "@/components/clients/new-client-dialog";
import { ClientsTable } from "@/components/clients/clients-table";
import { DataTablePagination } from "@/components/data-table/data-table-pagination";
import { DataTableToolbar } from "@/components/data-table/data-table-toolbar";
import { PageTitle } from "@/components/layout/app-shell";
import { requireRole } from "@/server/auth/session";
import { db } from "@/server/db/client";
import { listClients } from "@/server/services/clients";

export const metadata = { title: "Clientes" };

export default async function AdminClientesPage({ searchParams }: PageProps<"/admin/clientes">) {
  await requireRole("admin");
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : undefined;
  const page = Math.max(1, Number(sp.pagina) || 1);
  const { rows, total, pageCount } = await listClients(db, { q, page });

  return (
    <>
      <PageTitle title="Clientes" description="Pesquise por nome, empresa, NIF, telefone ou e-mail." />
      <DataTableToolbar placeholder="Pesquisar clientes…" accoes={<NewClientDialog />} />
      <ClientsTable data={rows} basePath="/admin/clientes" />
      <DataTablePagination page={page} pageCount={pageCount} total={total} />
    </>
  );
}
