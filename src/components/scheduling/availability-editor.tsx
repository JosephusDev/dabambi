"use client";

/**
 * Editor da disponibilidade semanal (RF06). Cada dia tem 0..n intervalos (ex.: manhã e tarde).
 * O servidor valida com o mesmo schema (horas válidas, fim > início, sem sobreposições).
 */
import { Copy, Plus, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { DIAS_SEMANA, minutesOf } from "@/lib/time";
import { cn } from "@/lib/utils";
import { saveAvailabilityAction } from "@/server/actions/scheduling";

type Intervalo = { horaInicio: string; horaFim: string };

/** Segunda a domingo (a semana de trabalho começa à segunda em Angola). */
const ORDEM = [1, 2, 3, 4, 5, 6, 0] as const;

function erroDoDia(intervalos: Intervalo[]): string | null {
  for (const i of intervalos) {
    if (!i.horaInicio || !i.horaFim) return "Preencha as horas.";
    if (minutesOf(i.horaFim) <= minutesOf(i.horaInicio)) return "O fim tem de ser depois do início.";
  }
  const ord = [...intervalos].sort((a, b) => minutesOf(a.horaInicio) - minutesOf(b.horaInicio));
  for (let k = 1; k < ord.length; k++) {
    const a = ord[k - 1];
    const b = ord[k];
    if (a && b && minutesOf(b.horaInicio) < minutesOf(a.horaFim)) return "Há intervalos sobrepostos.";
  }
  return null;
}

export function AvailabilityEditor({ inicial }: { inicial: Intervalo[][] }) {
  const [dias, setDias] = useState<Intervalo[][]>(inicial);
  const [pending, startTransition] = useTransition();
  const erros = dias.map(erroDoDia);
  const temErros = erros.some(Boolean);

  const actualizar = (dia: number, fn: (atual: Intervalo[]) => Intervalo[]) =>
    setDias((d) => d.map((ints, i) => (i === dia ? fn(ints) : ints)));

  function copiarParaDiasUteis(origem: number) {
    const modelo = dias[origem] ?? [];
    setDias((d) => d.map((ints, i) => (i >= 1 && i <= 5 ? modelo.map((x) => ({ ...x })) : ints)));
    toast.info(`Horário de ${DIAS_SEMANA[origem]} copiado para segunda a sexta.`);
  }

  function guardar() {
    startTransition(async () => {
      const r = await saveAvailabilityAction({
        dias: dias.map((intervalos, diaSemana) => ({ diaSemana, intervalos })),
      });
      if (r.ok) toast.success(r.message ?? "Guardado.");
      else toast.error(r.error);
    });
  }

  return (
    <div className="space-y-3">
      {ORDEM.map((dia) => {
        const intervalos = dias[dia] ?? [];
        const activo = intervalos.length > 0;
        const erro = erros[dia];
        return (
          <Card key={dia} className={cn(!activo && "bg-muted/40")}>
            <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-start">
              <div className="flex w-48 shrink-0 items-center gap-3">
                <Switch
                  id={`dia-${dia}`}
                  checked={activo}
                  onCheckedChange={(v) => actualizar(dia, () => (v ? [{ horaInicio: "08:00", horaFim: "12:00" }] : []))}
                />
                <label htmlFor={`dia-${dia}`} className="font-medium">
                  {DIAS_SEMANA[dia]}
                </label>
              </div>
              <div className="flex-1 space-y-2">
                {!activo ? <p className="pt-1.5 text-sm text-muted-foreground">Sem atendimento</p> : null}
                {intervalos.map((int, k) => (
                  <div key={k} className="flex flex-wrap items-center gap-2">
                    <Input
                      type="time"
                      step={900}
                      value={int.horaInicio}
                      aria-label={`${DIAS_SEMANA[dia]}, intervalo ${k + 1}: início`}
                      className="w-32"
                      onChange={(e) =>
                        actualizar(dia, (a) => a.map((x, j) => (j === k ? { ...x, horaInicio: e.target.value } : x)))
                      }
                    />
                    <span aria-hidden>até</span>
                    <Input
                      type="time"
                      step={900}
                      value={int.horaFim}
                      aria-label={`${DIAS_SEMANA[dia]}, intervalo ${k + 1}: fim`}
                      className="w-32"
                      onChange={(e) =>
                        actualizar(dia, (a) => a.map((x, j) => (j === k ? { ...x, horaFim: e.target.value } : x)))
                      }
                    />
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Remover intervalo ${k + 1} de ${DIAS_SEMANA[dia]}`}
                      onClick={() => actualizar(dia, (a) => a.filter((_, j) => j !== k))}
                    >
                      <Trash2 aria-hidden />
                    </Button>
                  </div>
                ))}
                {erro ? (
                  <p role="alert" className="text-sm text-destructive">
                    {erro}
                  </p>
                ) : null}
              </div>
              {activo ? (
                <div className="flex gap-1 sm:flex-col">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={intervalos.length >= 6}
                    onClick={() => actualizar(dia, (a) => [...a, { horaInicio: "14:00", horaFim: "17:00" }])}
                  >
                    <Plus aria-hidden /> Intervalo
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => copiarParaDiasUteis(dia)}>
                    <Copy aria-hidden /> Copiar p/ seg–sex
                  </Button>
                </div>
              ) : null}
            </CardContent>
          </Card>
        );
      })}
      <div className="sticky bottom-0 -mx-1 flex items-center justify-end gap-3 bg-background/90 px-1 py-3 backdrop-blur">
        {temErros ? <p className="text-sm text-destructive">Corrija os erros antes de guardar.</p> : null}
        <Button onClick={guardar} disabled={pending || temErros}>
          {pending ? <Spinner aria-hidden /> : null} Guardar disponibilidade
        </Button>
      </div>
    </div>
  );
}
