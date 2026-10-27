"use client";

import Link from "next/link";
import { type DataColumn, DataTable } from "@/components/data-table/data-table";
import { ProposalStatusBadge } from "@/components/status-badge";
import { formatDate, formatKz } from "@/lib/format";
import type { EstadoProposta } from "@/server/db/schema/enums";

export type PropostaLinha = {
  id: string;
  numero: string;
  estado: EstadoProposta;
  total: string;
  validade: string;
  criadoEm: Date;
  cliente: string;
  empresa: string | null;
  consultor: string;
};

export function ProposalsTable({
  data,
  base,
  mostrarConsultor,
}: {
  data: PropostaLinha[];
  base: string;
  mostrarConsultor?: boolean;
}) {
  const columns: DataColumn<PropostaLinha>[] = [
    {
      id: "numero",
      header: "Número",
      cell: ({ row }) => (
        <Link href={`${base}/${row.original.id}`} className="font-medium text-brand-blue tabular-nums hover:underline">
          {row.original.numero}
        </Link>
      ),
    },
    { id: "cliente", header: "Cliente", cell: ({ row }) => row.original.empresa ?? row.original.cliente },
    ...(mostrarConsultor
      ? [
          {
            id: "consultor",
            header: "Consultor",
            cell: ({ row }) => row.original.consultor,
          } satisfies DataColumn<PropostaLinha>,
        ]
      : []),
    {
      id: "total",
      header: "Total",
      cell: ({ row }) => <span className="tabular-nums">{formatKz(row.original.total)}</span>,
    },
    { id: "validade", header: "Validade", cell: ({ row }) => formatDate(`${row.original.validade}T12:00:00Z`) },
    { id: "estado", header: "Estado", cell: ({ row }) => <ProposalStatusBadge estado={row.original.estado} /> },
  ];
  return (
    <DataTable
      columns={columns}
      data={data}
      getRowId={(p) => p.id}
      vazio={{ titulo: "Sem propostas", descricao: "Crie a primeira proposta a partir dos serviços do catálogo." }}
    />
  );
}
