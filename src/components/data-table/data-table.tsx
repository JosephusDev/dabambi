"use client";

/**
 * Padrão "Data Table" do shadcn sobre TanStack Table v9.
 *
 * A paginação e a pesquisa são feitas NO SERVIDOR (parâmetros no URL), por isso a tabela
 * só precisa do núcleo (`tableFeatures({})`): recebe a página já filtrada e desenha-a.
 * Porquê: com milhares de clientes, enviar tudo para o browser seria lento em redes móveis.
 */
import { type ColumnDef, type RowData, tableFeatures, useTable } from "@tanstack/react-table";
import type { ReactNode } from "react";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export const coreFeatures = tableFeatures({});
export type CoreFeatures = typeof coreFeatures;
export type DataColumn<T extends RowData> = ColumnDef<CoreFeatures, T>;

type Props<T extends RowData> = {
  columns: DataColumn<T>[];
  data: T[];
  /** Texto do estado vazio (com orientação sobre o que fazer). */
  vazio: { titulo: string; descricao: string; accao?: ReactNode };
  getRowId?: (row: T) => string;
};

export function DataTable<T extends RowData>({ columns, data, vazio, getRowId }: Props<T>) {
  const table = useTable({
    features: coreFeatures,
    columns,
    data,
    getRowId: getRowId ? (row) => getRowId(row) : undefined,
  });

  if (data.length === 0) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyTitle>{vazio.titulo}</EmptyTitle>
          <EmptyDescription>{vazio.descricao}</EmptyDescription>
        </EmptyHeader>
        {vazio.accao}
      </Empty>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border">
      <Table>
        <TableHeader>
          {table.getHeaderGroups().map((group) => (
            <TableRow key={group.id}>
              {group.headers.map((header) => (
                <TableHead key={header.id} className="whitespace-nowrap">
                  {header.isPlaceholder ? null : <table.FlexRender header={header} />}
                </TableHead>
              ))}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {table.getRowModel().rows.map((row) => (
            <TableRow key={row.id}>
              {row.getAllCells().map((cell) => (
                <TableCell key={cell.id} className="align-top">
                  <table.FlexRender cell={cell} />
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
