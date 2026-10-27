"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { ESTADO_PEDIDO_LABEL } from "@/lib/labels";
import { ESTADOS_PEDIDO } from "@/lib/validations/workflow";
import { changeRequestStatusAction } from "@/server/actions/workflow";
import type { EstadoPedido } from "@/server/db/schema/enums";

/** A equipa muda a fase do pedido; o cliente é notificado e vê a nota no histórico. */
export function RequestStatusDialog({ id, titulo, estado }: { id: string; titulo: string; estado: EstadoPedido }) {
  const [open, setOpen] = useState(false);
  const proximo = ESTADOS_PEDIDO[ESTADOS_PEDIDO.indexOf(estado) + 1] ?? estado;
  const [novo, setNovo] = useState<EstadoPedido>(proximo);
  const [nota, setNota] = useState("");
  const [pending, startTransition] = useTransition();

  function guardar() {
    startTransition(async () => {
      const r = await changeRequestStatusAction({ requestId: id, estado: novo, nota: nota || undefined });
      if (r.ok) {
        toast.success(r.message ?? "Actualizado.");
        setOpen(false);
        setNota("");
      } else toast.error(r.error);
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          Mudar fase
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Mudar a fase do pedido</DialogTitle>
          <DialogDescription>{titulo}</DialogDescription>
        </DialogHeader>
        <Field>
          <FieldLabel htmlFor={`fase-${id}`}>Nova fase</FieldLabel>
          <Select value={novo} onValueChange={(v) => setNovo(v as EstadoPedido)}>
            <SelectTrigger id={`fase-${id}`}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ESTADOS_PEDIDO.map((e) => (
                <SelectItem key={e} value={e} disabled={e === estado}>
                  {ESTADO_PEDIDO_LABEL[e]}
                  {e === estado ? " (actual)" : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field>
          <FieldLabel htmlFor={`nota-${id}`}>Nota para o cliente (opcional)</FieldLabel>
          <Textarea
            id={`nota-${id}`}
            rows={3}
            value={nota}
            onChange={(e) => setNota(e.target.value)}
            maxLength={1000}
          />
          <FieldDescription>Aparece no histórico do pedido.</FieldDescription>
        </Field>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} disabled={pending}>
            Cancelar
          </Button>
          <Button onClick={guardar} disabled={pending || novo === estado}>
            {pending ? <Spinner aria-hidden /> : null} Guardar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
