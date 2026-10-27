import { AppointmentsTable } from "@/components/admin/appointments-table";
import { DataTablePagination } from "@/components/data-table/data-table-pagination";
import { DataTableToolbar } from "@/components/data-table/data-table-toolbar";
import { PageTitle } from "@/components/layout/app-shell";
import { ESTADO_MARCACAO_LABEL } from "@/lib/labels";
import { requireRole } from "@/server/auth/session";
import { db } from "@/server/db/client";
import { estadoMarcacaoEnum } from "@/server/db/schema";
import type { EstadoMarcacao } from "@/server/db/schema/enums";
import { listAllAppointments } from "@/server/services/appointments";
import { listTeam } from "@/server/services/catalog";

export const metadata = { title: "Marcações" };

const ehEstado = (v: unknown): v is EstadoMarcacao =>
  typeof v === "string" && (estadoMarcacaoEnum.enumValues as readonly string[]).includes(v);

export default async function AdminMarcacoesPage({ searchParams }: PageProps<"/admin/marcacoes">) {
  await requireRole("admin");
  const sp = await searchParams;
  const equipa = await listTeam(db);
  const estado = ehEstado(sp.estado) ? sp.estado : undefined;
  const consultantId =
    typeof sp.consultor === "string" && equipa.some((c) => c.id === sp.consultor) ? sp.consultor : undefined;
  const q = typeof sp.q === "string" ? sp.q : undefined;
  const page = Math.max(1, Number(sp.pagina) || 1);
  const { rows, total, pageCount } = await listAllAppointments(db, { page, estado, consultantId, q });

  return (
    <>
      <PageTitle title="Marcações" description="Todas as marcações, das mais recentes para as mais antigas." />
      <DataTableToolbar
        placeholder="Pesquisar por cliente ou empresa…"
        filtros={[
          {
            param: "estado",
            label: "Estado",
            opcoes: estadoMarcacaoEnum.enumValues.map((e) => ({ value: e, label: ESTADO_MARCACAO_LABEL[e] })),
          },
          { param: "consultor", label: "Consultor", opcoes: equipa.map((c) => ({ value: c.id, label: c.nome })) },
        ]}
      />
      <AppointmentsTable data={rows} />
      <DataTablePagination page={page} pageCount={pageCount} total={total} />
    </>
  );
}
