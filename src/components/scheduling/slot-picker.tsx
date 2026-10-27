"use client";

/**
 * Peças de escolha de data e horário, partilhadas pelo assistente de marcação (cliente)
 * e pelo reagendamento (consultor). Os horários vêm SEMPRE do servidor.
 */
import { CalendarSearch } from "lucide-react";
import { useCallback, useState, useTransition } from "react";
import { pt } from "react-day-picker/locale";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import type { ActionResult } from "@/lib/action-result";
import { formatLongDate, formatTime } from "@/lib/format";
import { addDays, luandaToDate, todayInLuanda } from "@/lib/time";
import { cn } from "@/lib/utils";
import type { HorariosResposta } from "@/server/actions/scheduling";

type Horario = { inicio: string; fim: string };

/** "AAAA-MM-DD" ↔ Date local do browser (só a parte do dia interessa ao calendário). */
const diaParaDate = (dia: string) => {
  const [y = 0, m = 1, d = 1] = dia.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const dateParaDia = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Estado da consulta de horários de um dia (com sugestão da próxima data quando não há vagas). */
export function useHorarios(fetchHorarios: (dia: string) => Promise<ActionResult<HorariosResposta>>) {
  const [dia, setDia] = useState<string | null>(null);
  const [resposta, setResposta] = useState<HorariosResposta | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const carregar = useCallback(
    (novoDia: string) => {
      setDia(novoDia);
      setErro(null);
      startTransition(async () => {
        const r = await fetchHorarios(novoDia);
        if (r.ok) setResposta(r.data);
        else {
          setResposta(null);
          setErro(r.error);
        }
      });
    },
    [fetchHorarios],
  );

  return { dia, resposta, erro, pending, carregar };
}

export function DayChooser({
  dia,
  onSelect,
  diasDaSemana,
}: {
  dia: string | null;
  onSelect: (dia: string) => void;
  /** Dias da semana (0–6) com disponibilidade; os restantes ficam desactivados. */
  diasDaSemana?: readonly number[];
}) {
  const hoje = diaParaDate(todayInLuanda());
  const limite = diaParaDate(addDays(todayInLuanda(), 90));
  return (
    <Calendar
      mode="single"
      locale={pt}
      selected={dia ? diaParaDate(dia) : undefined}
      onSelect={(d) => d && onSelect(dateParaDia(d))}
      disabled={[
        { before: hoje },
        { after: limite },
        ...(diasDaSemana ? [(d: Date) => !diasDaSemana.includes(d.getDay())] : []),
      ]}
      startMonth={hoje}
      endMonth={limite}
      className="rounded-lg border [--cell-size:--spacing(10)]"
    />
  );
}

export function SlotGrid({
  dia,
  resposta,
  pending,
  erro,
  value,
  onChange,
  onIrParaData,
}: {
  dia: string | null;
  resposta: HorariosResposta | null;
  pending: boolean;
  erro: string | null;
  value: string | null;
  onChange: (h: Horario) => void;
  onIrParaData: (dia: string) => void;
}) {
  if (!dia) {
    return <p className="text-sm text-muted-foreground">Escolha primeiro um dia no calendário.</p>;
  }
  if (pending) {
    return (
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4" aria-busy="true" aria-label="A carregar horários">
        {Array.from({ length: 8 }, (_, i) => (
          <Skeleton key={i} className="h-10" />
        ))}
      </div>
    );
  }
  if (erro) return <p className="text-sm text-destructive">{erro}</p>;
  if (!resposta) return null;

  if (resposta.horarios.length === 0) {
    return (
      <Empty className="border p-6">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <CalendarSearch aria-hidden />
          </EmptyMedia>
          <EmptyTitle>Sem vagas neste dia</EmptyTitle>
          <EmptyDescription>
            {resposta.proximaData
              ? `A próxima data com horários livres é ${formatLongDate(luandaToDate(resposta.proximaData, "12:00"))}.`
              : "Não encontrámos vagas nas próximas semanas. Experimente outro consultor."}
          </EmptyDescription>
        </EmptyHeader>
        {resposta.proximaData ? (
          <EmptyContent>
            <Button size="sm" onClick={() => onIrParaData(resposta.proximaData as string)}>
              Ver horários dessa data
            </Button>
          </EmptyContent>
        ) : null}
      </Empty>
    );
  }

  return (
    <div>
      <p className="mb-3 text-sm font-medium first-letter:uppercase">{formatLongDate(luandaToDate(dia, "12:00"))}</p>
      <div role="radiogroup" aria-label="Horários disponíveis" className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {resposta.horarios.map((h) => {
          const activo = value === h.inicio;
          return (
            <button
              key={h.inicio}
              type="button"
              role="radio"
              aria-checked={activo}
              onClick={() => onChange(h)}
              className={cn(
                "h-10 rounded-md border text-sm font-medium tabular-nums transition-colors",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                activo
                  ? "border-primary bg-primary text-primary-foreground"
                  : "bg-background hover:border-brand-blue hover:bg-brand-blue-soft",
              )}
            >
              {formatTime(h.inicio)}
            </button>
          );
        })}
      </div>
      <p className="mt-3 text-xs text-muted-foreground">Horas de Luanda (WAT, UTC+1).</p>
    </div>
  );
}
