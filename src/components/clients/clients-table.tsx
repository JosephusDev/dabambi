"use client";

import { Building2, UserRound } from "lucide-react";
import Link from "next/link";
import { type DataColumn, DataTable } from "@/components/data-table/data-table";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/format";
import type { TipoCliente } from "@/server/db/schema/enums";

export type ClienteLinha = {
  id: string;
  nome: string;
  email: string;
  telefone: string | null;
  tipo: TipoCliente;
  nomeEmpresa: string | null;
  nif: string | null;
  activo: boolean;
  criadoEm: Date;
};

function colunas(basePath: string): DataColumn<ClienteLinha>[] {
  return [
    {
      id: "cliente",
      header: "Cliente",
      cell: ({ row }) => {
        const c = row.original;
        return (
          <Link href={`${basePath}/${c.id}`} className="group flex items-start gap-2">
            {c.tipo === "empresa" ? (
              <Building2 className="mt-0.5 size-4 shrink-0 text-brand-blue" aria-label="Empresa" />
            ) : (
              <UserRound className="mt-0.5 size-4 shrink-0 text-brand-blue" aria-label="Particular" />
            )}
            <span>
              <span className="block font-medium group-hover:underline">{c.nomeEmpresa ?? c.nome}</span>
              {c.nomeEmpresa ? <span className="block text-xs text-muted-foreground">{c.nome}</span> : null}
            </span>
          </Link>
        );
      },
    },
    {
      id: "contactos",
      header: "Contactos",
      cell: ({ row }) => (
        <span className="text-sm">
          <span className="block">{row.original.email}</span>
          <span className="block text-muted-foreground">{row.original.telefone ?? "—"}</span>
        </span>
      ),
    },
    { id: "nif", header: "NIF", cell: ({ row }) => <span className="tabular-nums">{row.original.nif ?? "—"}</span> },
    {
      id: "estado",
      header: "Conta",
      cell: ({ row }) =>
        row.original.activo ? (
          <Badge className="border-transparent bg-success text-success-foreground">Activa</Badge>
        ) : (
          <Badge variant="outline">Desactivada</Badge>
        ),
    },
    { id: "registo", header: "Registo", cell: ({ row }) => formatDate(row.original.criadoEm) },
  ];
}

export function ClientsTable({ data, basePath }: { data: ClienteLinha[]; basePath: string }) {
  return (
    <DataTable
      columns={colunas(basePath)}
      data={data}
      getRowId={(c) => c.id}
      vazio={{
        titulo: "Nenhum cliente encontrado",
        descricao: "Experimente pesquisar por outra parte do nome, pelo NIF ou pelo telefone.",
      }}
    />
  );
}
