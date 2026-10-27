"use client";

/**
 * Acções sobre uma proposta: equipa (enviar, editar, eliminar rascunho) e cliente (aceitar/recusar).
 */
import { Check, FileDown, Pencil, Send, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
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
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { deleteDraftAction, respondProposalAction, sendProposalAction } from "@/server/actions/workflow";
import type { EstadoProposta } from "@/server/db/schema/enums";

export function PdfButton({ id }: { id: string }) {
  return (
    <Button variant="outline" asChild>
      <a href={`/api/propostas/${id}/pdf`} target="_blank" rel="noopener">
        <FileDown aria-hidden /> Ver PDF<span className="sr-only"> (abre numa nova janela)</span>
      </a>
    </Button>
  );
}

export function StaffProposalActions({
  id,
  estado,
  podeEditar,
}: {
  id: string;
  estado: EstadoProposta;
  podeEditar: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <>
      <PdfButton id={id} />
      {estado === "rascunho" && podeEditar ? (
        <>
          <Button variant="outline" asChild>
            <Link href={`/consultor/propostas/${id}/editar`}>
              <Pencil aria-hidden /> Editar
            </Link>
          </Button>
          <Button
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                const r = await sendProposalAction({ id });
                if (r.ok) {
                  toast.success(r.message ?? "Enviada.");
                  router.refresh();
                } else toast.error(r.error);
              })
            }
          >
            {pending ? <Spinner aria-hidden /> : <Send aria-hidden />} Enviar ao cliente
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive" disabled={pending}>
                <Trash2 aria-hidden /> Eliminar rascunho
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Eliminar o rascunho?</AlertDialogTitle>
                <AlertDialogDescription>O número desta proposta não volta a ser usado.</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Voltar</AlertDialogCancel>
                <AlertDialogAction
                  className="bg-destructive text-white hover:bg-destructive/90"
                  onClick={() =>
                    startTransition(async () => {
                      const r = await deleteDraftAction({ id });
                      if (r.ok) {
                        toast.success(r.message ?? "Eliminado.");
                        router.push("/consultor/propostas");
                      } else toast.error(r.error);
                    })
                  }
                >
                  Eliminar
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </>
      ) : null}
    </>
  );
}

export function ClientProposalActions({
  id,
  numero,
  estado,
  expirada,
}: {
  id: string;
  numero: string;
  estado: EstadoProposta;
  expirada: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function responder(resposta: "aceite" | "recusada") {
    startTransition(async () => {
      const r = await respondProposalAction({ id, resposta });
      if (r.ok) {
        toast.success(resposta === "aceite" ? "Proposta aceite. Obrigado!" : "Proposta recusada.");
        router.refresh();
      } else toast.error(r.error);
    });
  }

  return (
    <div className="flex flex-wrap gap-2">
      <PdfButton id={id} />
      {estado === "enviada" && !expirada ? (
        <>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button disabled={pending}>
                <Check aria-hidden /> Aceitar
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Aceitar a proposta {numero}?</AlertDialogTitle>
                <AlertDialogDescription>
                  O consultor é avisado e o seu pedido passa a “em execução”.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Voltar</AlertDialogCancel>
                <AlertDialogAction onClick={() => responder("aceite")}>Aceitar</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="outline" disabled={pending}>
                <X aria-hidden /> Recusar
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Recusar a proposta {numero}?</AlertDialogTitle>
                <AlertDialogDescription>
                  Pode falar com o consultor pelas Mensagens para pedir ajustes.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Voltar</AlertDialogCancel>
                <AlertDialogAction
                  className="bg-destructive text-white hover:bg-destructive/90"
                  onClick={() => responder("recusada")}
                >
                  Recusar
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </>
      ) : null}
      {estado === "enviada" && expirada ? (
        <p className="text-sm text-muted-foreground">Validade terminada — peça uma actualização.</p>
      ) : null}
    </div>
  );
}
