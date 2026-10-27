import { DataTablePagination } from "@/components/data-table/data-table-pagination";
import { DataTableToolbar } from "@/components/data-table/data-table-toolbar";
import { PageTitle } from "@/components/layout/app-shell";
import { NewUserDialog } from "@/components/users/new-user-dialog";
import { UsersTable } from "@/components/users/users-table";
import { isRole, ROLE_LABEL, ROLES } from "@/lib/roles";
import { requireRole } from "@/server/auth/session";
import { db } from "@/server/db/client";
import { listUsers } from "@/server/services/users";

export const metadata = { title: "Utilizadores" };

export default async function UtilizadoresPage({ searchParams }: PageProps<"/admin/utilizadores">) {
  const ctx = await requireRole("admin");
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : undefined;
  const perfil = isRole(sp.perfil) ? sp.perfil : undefined;
  const page = Math.max(1, Number(sp.pagina) || 1);
  const { rows, total, pageCount } = await listUsers(db, { q, perfil, page });

  return (
    <>
      <PageTitle
        title="Utilizadores"
        description="Crie contas de equipa, atribua perfis, active ou desactive contas e redefina palavras-passe."
      />
      <DataTableToolbar
        placeholder="Pesquisar por nome ou e-mail…"
        filtros={[{ param: "perfil", label: "Perfil", opcoes: ROLES.map((r) => ({ value: r, label: ROLE_LABEL[r] })) }]}
        accoes={<NewUserDialog />}
      />
      <UsersTable data={rows} actualId={ctx.userId} />
      <DataTablePagination page={page} pageCount={pageCount} total={total} />
    </>
  );
}
