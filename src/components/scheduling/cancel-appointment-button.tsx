"use client";

/**
 * Botão + diálogo de confirmação para cancelar uma marcação (cliente ou consultor).
 */
import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import type { ActionResult } from "@/lib/action-result";

export function CancelAppointmentButton({
  id,
  descricao,
  action,
  onDone,
  size = "sm",
}: {
  id: string;
  descricao: string;
  action: (input: { id: string; motivo?: string }) => Promise<ActionResult<unknown>>;
  onDone?: () => void;
  size?: "sm" | "default";
}) {
  const [open, setOpen] = useState(false);
  const [motivo, setMotivo] = useState("");
  const [pending, startTransition] = useTransition();

  function cancelar() {
    startTransition(async () => {
      const r = await action({ id, motivo: motivo || undefined });
      if (r.ok) {
        toast.success(r.message ?? "Marcação cancelada.");
        setOpen(false);
        onDone?.();
      } else {
        toast.error(r.error);
      }
    });
  }

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button variant="destructive" size={size}>
          Cancelar
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Cancelar a marcação?</AlertDialogTitle>
          <AlertDialogDescription>{descricao}. O horário fica livre para outras pessoas.</AlertDialogDescription>
        </AlertDialogHeader>
        <Field>
          <FieldLabel htmlFor={`motivo-${id}`}>Motivo (opcional)</FieldLabel>
          <Textarea
            id={`motivo-${id}`}
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            maxLength={500}
            rows={2}
          />
        </Field>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Manter</AlertDialogCancel>
          <Button variant="destructive" onClick={cancelar} disabled={pending}>
            {pending ? <Spinner aria-hidden /> : null} Cancelar marcação
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
