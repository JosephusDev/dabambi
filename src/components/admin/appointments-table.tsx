"use client";

import { type DataColumn, DataTable } from "@/components/data-table/data-table";
import { AppointmentStatusBadge } from "@/components/status-badge";
import { formatDateTime } from "@/lib/format";
import { MODALIDADE_LABEL } from "@/lib/labels";
import type { EstadoMarcacao, Modalidade } from "@/server/db/schema/enums";

export type MarcacaoLinha = {
  id: string;
  inicio: Date;
  estado: EstadoMarcacao;
  modalidade: Modalidade;
  servico: string;
  cliente: string;
  empresa: string | null;
  consultor: string;
};

const columns: DataColumn<MarcacaoLinha>[] = [
  {
    id: "data",
    header: "Data",
    cell: ({ row }) => <span className="whitespace-nowrap">{formatDateTime(row.original.inicio)}</span>,
  },
  {
    id: "cliente",
    header: "Cliente",
    cell: ({ row }) => (
      <span>
        <span className="block font-medium">{row.original.empresa ?? row.original.cliente}</span>
        {row.original.empresa ? (
          <span className="block text-xs text-muted-foreground">{row.original.cliente}</span>
        ) : null}
      </span>
    ),
  },
  { id: "servico", header: "Serviço", cell: ({ row }) => row.original.servico },
  { id: "consultor", header: "Consultor", cell: ({ row }) => row.original.consultor },
  { id: "modalidade", header: "Modalidade", cell: ({ row }) => MODALIDADE_LABEL[row.original.modalidade] },
  { id: "estado", header: "Estado", cell: ({ row }) => <AppointmentStatusBadge estado={row.original.estado} /> },
];

export function AppointmentsTable({ data }: { data: MarcacaoLinha[] }) {
  return (
    <DataTable
      columns={columns}
      data={data}
      getRowId={(m) => m.id}
      vazio={{ titulo: "Sem marcações", descricao: "Não há marcações com estes filtros." }}
    />
  );
}
