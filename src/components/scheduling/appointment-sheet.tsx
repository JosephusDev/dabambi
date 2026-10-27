"use client";

/**
 * Painel lateral com os detalhes de uma marcação e as acções do consultor.
 * Só mostra as acções permitidas no estado actual (a mesma regra é verificada no servidor).
 */
import { CalendarClock, Check, ClipboardCheck, MapPin, Phone, Video } from "lucide-react";
import { useCallback, useState, useTransition } from "react";
import { toast } from "sonner";
import { AppointmentStatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { formatDateTime, formatTime } from "@/lib/format";
import { MODALIDADE_LABEL } from "@/lib/labels";
import type { EstadoMarcacao, Modalidade } from "@/server/db/schema/enums";
import {
  cancelAppointmentAction,
  completeAppointmentAction,
  confirmAppointmentAction,
  getRescheduleSlotsAction,
  rescheduleAppointmentAction,
} from "@/server/actions/scheduling";
import { CancelAppointmentButton } from "./cancel-appointment-button";
import { DayChooser, SlotGrid, useHorarios } from "./slot-picker";

export type EventoAgenda = {
  id: string;
  inicio: string;
  fim: string;
  estado: EstadoMarcacao;
  modalidade: Modalidade;
  linkVideo: string | null;
  observacoes: string | null;
  resumoAtendimento: string | null;
  servico: string;
  cliente: string;
  clienteTelefone: string | null;
  empresa: string | null;
};

const PODE: Record<"confirmar" | "reagendar" | "cancelar" | "concluir", readonly EstadoMarcacao[]> = {
  confirmar: ["pendente", "reagendada"],
  reagendar: ["pendente", "confirmada", "reagendada"],
  cancelar: ["pendente", "confirmada", "reagendada"],
  concluir: ["confirmada", "reagendada"],
};

export function AppointmentSheet({
  evento,
  onClose,
  onChanged,
}: {
  evento: EventoAgenda | null;
  onClose: () => void;
  onChanged: () => void;
}) {
  return (
    <Sheet open={Boolean(evento)} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-md">
        {evento ? <Conteudo key={evento.id} evento={evento} onChanged={onChanged} /> : null}
      </SheetContent>
    </Sheet>
  );
}

function Conteudo({ evento: e, onChanged }: { evento: EventoAgenda; onChanged: () => void }) {
  const [modo, setModo] = useState<"detalhes" | "reagendar" | "concluir">("detalhes");
  const [resumo, setResumo] = useState("");
  const [novoInicio, setNovoInicio] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const jaComecou = new Date(e.inicio) <= new Date();

  const fetchHorarios = useCallback((dia: string) => getRescheduleSlotsAction({ id: e.id, dia }), [e.id]);
  const horarios = useHorarios(fetchHorarios);

  function executar(fn: () => Promise<{ ok: boolean; message?: string; error?: string }>) {
    startTransition(async () => {
      const r = await fn();
      if (r.ok) {
        toast.success(r.message ?? "Feito.");
        onChanged();
      } else toast.error(r.error);
    });
  }

  return (
    <>
      <SheetHeader>
        <SheetTitle>{e.servico}</SheetTitle>
        <SheetDescription>
          {formatDateTime(e.inicio)}–{formatTime(e.fim)}
        </SheetDescription>
        <div>
          <AppointmentStatusBadge estado={e.estado} />
        </div>
      </SheetHeader>

      <div className="space-y-4 px-4 text-sm">
        <div>
          <p className="font-medium">{e.empresa ?? e.cliente}</p>
          {e.empresa ? <p className="text-muted-foreground">{e.cliente}</p> : null}
          {e.clienteTelefone ? (
            <a
              href={`tel:${e.clienteTelefone}`}
              className="mt-1 inline-flex items-center gap-1.5 text-brand-blue hover:underline"
            >
              <Phone className="size-4" aria-hidden /> {e.clienteTelefone}
            </a>
          ) : null}
        </div>
        <p className="flex items-center gap-1.5">
          {e.modalidade === "videoconferencia" ? (
            <Video className="size-4 text-brand-blue" aria-hidden />
          ) : (
            <MapPin className="size-4 text-brand-blue" aria-hidden />
          )}
          {MODALIDADE_LABEL[e.modalidade]}
          {e.linkVideo ? (
            <a href={e.linkVideo} target="_blank" rel="noopener" className="ml-2 font-medium text-brand-blue underline">
              Abrir videochamada<span className="sr-only"> (abre numa nova janela)</span>
            </a>
          ) : null}
        </p>
        {e.observacoes ? (
          <div>
            <p className="text-xs text-muted-foreground">Observações</p>
            <p className="whitespace-pre-wrap">{e.observacoes}</p>
          </div>
        ) : null}
        {e.resumoAtendimento ? (
          <div className="rounded-md bg-muted/60 p-3">
            <p className="text-xs text-muted-foreground">Registo do atendimento</p>
            <p className="whitespace-pre-wrap">{e.resumoAtendimento}</p>
          </div>
        ) : null}

        <Separator />

        {modo === "reagendar" ? (
          <section aria-label="Reagendar" className="space-y-4">
            <p className="font-medium">Novo dia e horário</p>
            <DayChooser
              dia={horarios.dia}
              onSelect={(d) => {
                setNovoInicio(null);
                horarios.carregar(d);
              }}
            />
            <SlotGrid
              dia={horarios.dia}
              resposta={horarios.resposta}
              pending={horarios.pending}
              erro={horarios.erro}
              value={novoInicio}
              onChange={(h) => setNovoInicio(h.inicio)}
              onIrParaData={(d) => horarios.carregar(d)}
            />
            <div className="flex gap-2">
              <Button variant="ghost" onClick={() => setModo("detalhes")} disabled={pending}>
                Voltar
              </Button>
              <Button
                disabled={!novoInicio || pending}
                onClick={() =>
                  novoInicio && executar(() => rescheduleAppointmentAction({ id: e.id, inicio: novoInicio }))
                }
              >
                {pending ? <Spinner aria-hidden /> : null} Reagendar
              </Button>
            </div>
          </section>
        ) : null}

        {modo === "concluir" ? (
          <section aria-label="Registar atendimento" className="space-y-3">
            <Field>
              <FieldLabel htmlFor="resumo">Registo do atendimento</FieldLabel>
              <Textarea
                id="resumo"
                rows={5}
                value={resumo}
                onChange={(ev) => setResumo(ev.target.value)}
                placeholder="O que foi tratado, documentos pedidos, próximos passos…"
              />
            </Field>
            <div className="flex gap-2">
              <Button variant="ghost" onClick={() => setModo("detalhes")} disabled={pending}>
                Voltar
              </Button>
              <Button
                disabled={resumo.trim().length < 5 || pending}
                onClick={() => executar(() => completeAppointmentAction({ id: e.id, resumo }))}
              >
                {pending ? <Spinner aria-hidden /> : null} Concluir reunião
              </Button>
            </div>
          </section>
        ) : null}
      </div>

      {modo === "detalhes" ? (
        <SheetFooter className="flex-col gap-2 sm:flex-col">
          {PODE.confirmar.includes(e.estado) ? (
            <Button onClick={() => executar(() => confirmAppointmentAction({ id: e.id }))} disabled={pending}>
              {pending ? <Spinner aria-hidden /> : <Check aria-hidden />} Confirmar
            </Button>
          ) : null}
          {PODE.concluir.includes(e.estado) && jaComecou ? (
            <Button variant="secondary" onClick={() => setModo("concluir")}>
              <ClipboardCheck aria-hidden /> Registar atendimento e concluir
            </Button>
          ) : null}
          {PODE.reagendar.includes(e.estado) ? (
            <Button variant="outline" onClick={() => setModo("reagendar")}>
              <CalendarClock aria-hidden /> Reagendar
            </Button>
          ) : null}
          {PODE.cancelar.includes(e.estado) ? (
            <CancelAppointmentButton
              id={e.id}
              size="default"
              descricao={`${e.servico} com ${e.empresa ?? e.cliente}, ${formatDateTime(e.inicio)}`}
              action={cancelAppointmentAction}
              onDone={onChanged}
            />
          ) : null}
        </SheetFooter>
      ) : null}
    </>
  );
}
