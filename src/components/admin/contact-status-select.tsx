"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ESTADO_CONTACTO_LABEL } from "@/lib/labels";
import { updateContactStatusAction } from "@/server/actions/contact";
import type { EstadoContacto } from "@/server/db/schema/enums";

const ESTADOS = Object.keys(ESTADO_CONTACTO_LABEL) as EstadoContacto[];

export function ContactStatusSelect({ id, estado, nome }: { id: string; estado: EstadoContacto; nome: string }) {
  const [pending, startTransition] = useTransition();

  return (
    <Select
      defaultValue={estado}
      disabled={pending}
      onValueChange={(valor) =>
        startTransition(async () => {
          const r = await updateContactStatusAction({ id, estado: valor });
          if (r.ok) toast.success(r.message ?? "Actualizado.");
          else toast.error(r.error);
        })
      }
    >
      <SelectTrigger size="sm" className="w-40" aria-label={`Estado do pedido de ${nome}`}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {ESTADOS.map((e) => (
          <SelectItem key={e} value={e}>
            {ESTADO_CONTACTO_LABEL[e]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
