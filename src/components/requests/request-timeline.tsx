/**
 * Linha temporal de um pedido (RF14): as 5 fases + histórico de mudanças com data, autor e nota.
 */
import { Check } from "lucide-react";
import { formatDateTime } from "@/lib/format";
import { ESTADO_PEDIDO_LABEL } from "@/lib/labels";
import { cn } from "@/lib/utils";
import type { EstadoPedido } from "@/server/db/schema/enums";

const FASES: readonly EstadoPedido[] = ["recebido", "em_analise", "proposta_enviada", "em_execucao", "concluido"];

type Evento = { estadoNovo: EstadoPedido; nota: string | null; criadoEm: Date; autor: string | null };

export function RequestTimeline({ estado, eventos }: { estado: EstadoPedido; eventos: Evento[] }) {
  const actual = FASES.indexOf(estado);
  return (
    <div className="space-y-5">
      <ol className="grid grid-cols-5 gap-1" aria-label="Fases do pedido">
        {FASES.map((fase, i) => {
          const feita = i < actual || estado === "concluido";
          const corrente = i === actual && estado !== "concluido";
          return (
            <li
              key={fase}
              className="flex flex-col items-center text-center"
              aria-current={corrente ? "step" : undefined}
            >
              <span className="flex w-full items-center">
                <span
                  className={cn(
                    "h-0.5 flex-1",
                    i === 0 ? "bg-transparent" : i <= actual ? "bg-brand-blue" : "bg-border",
                  )}
                />
                <span
                  className={cn(
                    "flex size-7 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold",
                    feita && "border-brand-blue bg-brand-blue-surface text-white",
                    corrente && "border-primary bg-primary text-primary-foreground",
                    !feita && !corrente && "border-border bg-background text-muted-foreground",
                  )}
                >
                  {feita ? <Check className="size-3.5" aria-hidden /> : i + 1}
                </span>
                <span
                  className={cn(
                    "h-0.5 flex-1",
                    i === FASES.length - 1 ? "bg-transparent" : i < actual ? "bg-brand-blue" : "bg-border",
                  )}
                />
              </span>
              <span
                className={cn(
                  "mt-1.5 text-[11px] leading-tight sm:text-xs",
                  corrente ? "font-semibold" : "text-muted-foreground",
                )}
              >
                {ESTADO_PEDIDO_LABEL[fase]}
              </span>
            </li>
          );
        })}
      </ol>

      <details className="group rounded-lg border bg-muted/30 px-3 py-2 text-sm">
        <summary className="cursor-pointer font-medium select-none">Histórico ({eventos.length})</summary>
        <ol className="mt-3 space-y-3 border-l pl-4">
          {[...eventos].reverse().map((e, i) => (
            <li key={i} className="relative">
              <span className="absolute top-1.5 -left-[21px] size-2.5 rounded-full bg-brand-blue" aria-hidden />
              <p>
                <span className="font-medium">{ESTADO_PEDIDO_LABEL[e.estadoNovo]}</span>{" "}
                <span className="text-muted-foreground">
                  · {formatDateTime(e.criadoEm)}
                  {e.autor ? ` · ${e.autor}` : ""}
                </span>
              </p>
              {e.nota ? <p className="text-muted-foreground">{e.nota}</p> : null}
            </li>
          ))}
        </ol>
      </details>
    </div>
  );
}
