"use client";

/**
 * Sino de notificações internas (RF07) com contador de não lidas.
 * Actualiza por polling a cada 30 s (pausado com o separador inactivo).
 */
import { Bell, CalendarDays, CheckCheck, FileSignature, ListChecks, MessageSquare, Settings } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { usePolling } from "@/hooks/use-polling";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { getNotificationsAction, markNotificationsReadAction } from "@/server/actions/workflow";

type Notificacao = { id: string; tipo: string; titulo: string; link: string | null; lida: boolean; criadoEm: string };

const ICONE: Record<string, typeof Bell> = {
  marcacao: CalendarDays,
  proposta: FileSignature,
  mensagem: MessageSquare,
  pedido: ListChecks,
  sistema: Settings,
};

export function NotificationBell() {
  const router = useRouter();
  const [lista, setLista] = useState<Notificacao[]>([]);
  const [porLer, setPorLer] = useState(0);
  const [open, setOpen] = useState(false);
  const [, startTransition] = useTransition();

  const carregar = useCallback(async () => {
    const r = await getNotificationsAction();
    if (r.ok) {
      setLista(r.data.lista);
      setPorLer(r.data.porLer);
    }
  }, []);

  usePolling(carregar, 30_000, { imediato: true });

  function abrir(n: Notificacao) {
    setOpen(false);
    startTransition(async () => {
      if (!n.lida) await markNotificationsReadAction({ id: n.id });
      await carregar();
      if (n.link) router.push(n.link);
    });
  }

  function marcarTodas() {
    startTransition(async () => {
      await markNotificationsReadAction({});
      await carregar();
    });
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative"
          aria-label={porLer > 0 ? `Notificações: ${porLer} por ler` : "Notificações"}
        >
          <Bell aria-hidden />
          {porLer > 0 ? (
            <span className="absolute -top-0.5 -right-0.5 flex min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] leading-4 font-bold text-white tabular-nums">
              {porLer > 9 ? "9+" : porLer}
            </span>
          ) : null}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <p className="font-semibold">Notificações</p>
          {porLer > 0 ? (
            <Button variant="ghost" size="xs" onClick={marcarTodas}>
              <CheckCheck aria-hidden /> Marcar todas como lidas
            </Button>
          ) : null}
        </div>
        {lista.length === 0 ? (
          <p className="p-6 text-center text-sm text-muted-foreground">Sem notificações por agora.</p>
        ) : (
          <ul className="max-h-96 overflow-y-auto">
            {lista.map((n) => {
              const Icone = ICONE[n.tipo] ?? Bell;
              return (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => abrir(n)}
                    className={cn(
                      "flex w-full gap-3 border-b px-4 py-3 text-left text-sm transition-colors last:border-b-0 hover:bg-muted/60",
                      !n.lida && "bg-brand-blue-soft/60",
                    )}
                  >
                    <Icone className="mt-0.5 size-4 shrink-0 text-brand-blue" aria-hidden />
                    <span className="flex-1">
                      <span className={cn("block", !n.lida && "font-semibold")}>{n.titulo}</span>
                      <span className="text-xs text-muted-foreground">{formatDateTime(n.criadoEm)}</span>
                    </span>
                    {!n.lida ? (
                      <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" aria-label="Por ler" />
                    ) : null}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </PopoverContent>
    </Popover>
  );
}
