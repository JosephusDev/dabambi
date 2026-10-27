"use client";

import { Pencil, Trash2 } from "lucide-react";
import { useTransition } from "react";
import { toast } from "sonner";
import { type DataColumn, DataTable } from "@/components/data-table/data-table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatKz } from "@/lib/format";
import { deleteServiceAction } from "@/server/actions/management";
import { ServiceDialog } from "./service-dialog";

export type ServicoLinha = {
  id: string;
  nome: string;
  slug: string;
  descricao: string;
  precoReferencia: string;
  duracaoMin: number;
  ativo: boolean;
  marcacoes: number;
};

function EliminarServico({ s }: { s: ServicoLinha }) {
  const [pending, startTransition] = useTransition();
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={`Eliminar ${s.nome}`} disabled={pending}>
          <Trash2 aria-hidden />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Eliminar “{s.nome}”?</AlertDialogTitle>
          <AlertDialogDescription>
            {s.marcacoes > 0
              ? `Este serviço tem ${s.marcacoes} marcação(ões) e não pode ser eliminado. Desactive-o para o esconder do site.`
              : "Esta acção não pode ser desfeita."}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Voltar</AlertDialogCancel>
          {s.marcacoes === 0 ? (
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={() =>
                startTransition(async () => {
                  const r = await deleteServiceAction({ id: s.id });
                  if (r.ok) toast.success(r.message ?? "Eliminado.");
                  else toast.error(r.error);
                })
              }
            >
              Eliminar
            </AlertDialogAction>
          ) : null}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

const columns: DataColumn<ServicoLinha>[] = [
  {
    id: "nome",
    header: "Serviço",
    cell: ({ row }) => (
      <span>
        <span className="block font-medium">{row.original.nome}</span>
        <span className="block text-xs text-muted-foreground">/servicos/{row.original.slug}</span>
      </span>
    ),
  },
  {
    id: "preco",
    header: "Preço ref.",
    cell: ({ row }) => <span className="tabular-nums">{formatKz(row.original.precoReferencia)}</span>,
  },
  { id: "duracao", header: "Duração", cell: ({ row }) => `${row.original.duracaoMin} min` },
  {
    id: "marcacoes",
    header: "Marcações",
    cell: ({ row }) => <span className="tabular-nums">{row.original.marcacoes}</span>,
  },
  {
    id: "estado",
    header: "Estado",
    cell: ({ row }) =>
      row.original.ativo ? (
        <Badge className="border-transparent bg-success text-success-foreground">Activo</Badge>
      ) : (
        <Badge variant="outline">Inactivo</Badge>
      ),
  },
  {
    id: "accoes",
    header: () => <span className="sr-only">Acções</span>,
    cell: ({ row }) => {
      const s = row.original;
      return (
        <div className="flex justify-end gap-1">
          <ServiceDialog
            servico={s}
            trigger={
              <Button variant="ghost" size="icon" aria-label={`Editar ${s.nome}`}>
                <Pencil aria-hidden />
              </Button>
            }
          />
          <EliminarServico s={s} />
        </div>
      );
    },
  },
];

export function ServicesTable({ data }: { data: ServicoLinha[] }) {
  return (
    <DataTable
      columns={columns}
      data={data}
      getRowId={(s) => s.id}
      vazio={{ titulo: "Ainda não há serviços", descricao: "Crie o primeiro serviço para o mostrar no site." }}
    />
  );
}
