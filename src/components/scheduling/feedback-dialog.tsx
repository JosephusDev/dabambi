"use client";

/**
 * Avaliação de uma reunião concluída (RF15): nota de 1 a 5 (botões de opção acessíveis) e comentário.
 */
import { Star } from "lucide-react";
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
import { Field, FieldLabel } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { submitFeedbackAction } from "@/server/actions/scheduling";

const ROTULOS = ["", "Muito insatisfeito", "Insatisfeito", "Razoável", "Satisfeito", "Muito satisfeito"];

export function FeedbackDialog({ appointmentId, descricao }: { appointmentId: string; descricao: string }) {
  const [open, setOpen] = useState(false);
  const [nota, setNota] = useState(0);
  const [comentario, setComentario] = useState("");
  const [pending, startTransition] = useTransition();

  function enviar() {
    startTransition(async () => {
      const r = await submitFeedbackAction({ appointmentId, nota, comentario: comentario || undefined });
      if (r.ok) {
        toast.success(r.message ?? "Obrigado pela sua avaliação!");
        setOpen(false);
      } else toast.error(r.error);
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          <Star aria-hidden /> Avaliar
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Como correu a reunião?</DialogTitle>
          <DialogDescription>{descricao}</DialogDescription>
        </DialogHeader>
        <fieldset>
          <legend className="mb-2 text-sm font-medium">Nota</legend>
          <div role="radiogroup" aria-label="Nota de 1 a 5" className="flex gap-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={nota === n}
                aria-label={`${n} — ${ROTULOS[n]}`}
                onClick={() => setNota(n)}
                className="rounded-md p-1 focus-visible:outline-2 focus-visible:outline-ring"
              >
                <Star
                  className={cn("size-8", n <= nota ? "fill-primary text-primary" : "text-muted-foreground/50")}
                  aria-hidden
                />
              </button>
            ))}
          </div>
          <p className="mt-1 h-5 text-sm text-muted-foreground" aria-live="polite">
            {nota ? ROTULOS[nota] : ""}
          </p>
        </fieldset>
        <Field>
          <FieldLabel htmlFor={`coment-${appointmentId}`}>Comentário (opcional)</FieldLabel>
          <Textarea
            id={`coment-${appointmentId}`}
            rows={3}
            maxLength={1000}
            value={comentario}
            onChange={(e) => setComentario(e.target.value)}
          />
        </Field>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} disabled={pending}>
            Agora não
          </Button>
          <Button onClick={enviar} disabled={pending || nota === 0}>
            {pending ? <Spinner aria-hidden /> : null} Enviar avaliação
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
