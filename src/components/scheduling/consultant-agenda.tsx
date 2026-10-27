"use client";

/**
 * Agenda do consultor (RF06) com FullCalendar 7 (plugins importados de @fullcalendar/react/*).
 * Os eventos são pedidos ao servidor para o intervalo visível; um clique abre o painel de acções.
 */
import FullCalendar, { type CalendarRef, type EventInput } from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/react/daygrid";
import listPlugin from "@fullcalendar/react/list";
import ptLocale from "@fullcalendar/react/locales/pt";
import timeGridPlugin from "@fullcalendar/react/timegrid";
import formaTheme from "@fullcalendar/react/themes/forma";
import "@fullcalendar/react/skeleton.css";
import "@fullcalendar/react/themes/forma/theme.css";
import "./agenda.css";
import { useCallback, useRef, useState } from "react";
import { toast } from "sonner";
import { TIMEZONE } from "@/lib/format";
import { COR_ESTADO_MARCACAO } from "@/lib/labels";
import { getAgendaAction } from "@/server/actions/scheduling";
import { AppointmentSheet, type EventoAgenda } from "./appointment-sheet";

export function ConsultantAgenda() {
  const ref = useRef<CalendarRef>(null);
  const [seleccionado, setSeleccionado] = useState<EventoAgenda | null>(null);
  // No telemóvel a vista de lista é mais legível do que a grelha semanal.
  const [telemovel] = useState(() => typeof window !== "undefined" && window.innerWidth < 768);

  const carregar = useCallback(async (info: { start: Date; end: Date }): Promise<EventInput[]> => {
    const r = await getAgendaAction({ de: info.start.toISOString(), ate: info.end.toISOString() });
    if (!r.ok) {
      toast.error(r.error);
      return [];
    }
    return r.data.map((e) => ({
      id: e.id,
      title: `${e.empresa ?? e.cliente} · ${e.servico}`,
      start: e.inicio,
      end: e.fim,
      color: COR_ESTADO_MARCACAO[e.estado],
      contrastColor: e.estado === "pendente" ? "#1C1206" : "#FFFFFF",
      classNames: e.estado === "cancelada" ? ["line-through", "opacity-70"] : [],
      extendedProps: { dados: e },
    }));
  }, []);

  const recarregar = () => ref.current?.getApi().refetchEvents();

  return (
    <div className="agenda-dabambi rounded-xl border bg-card p-2 sm:p-4">
      <FullCalendar
        ref={ref}
        plugins={[formaTheme, timeGridPlugin, dayGridPlugin, listPlugin]}
        locale={ptLocale}
        timeZone={TIMEZONE}
        initialView={telemovel ? "listWeek" : "timeGridWeek"}
        headerToolbar={
          telemovel
            ? { start: "prev,next", center: "title", end: "today" }
            : { start: "prev,next today", center: "title", end: "timeGridWeek,dayGridMonth,listWeek" }
        }
        footerToolbar={telemovel ? { center: "listWeek,timeGridDay,dayGridMonth" } : false}
        titleFormat={telemovel ? { day: "numeric", month: "short" } : { month: "long", year: "numeric" }}
        firstDay={1}
        slotMinTime="07:00:00"
        slotMaxTime="19:00:00"
        allDaySlot={false}
        nowIndicator
        height="auto"
        events={carregar}
        eventClick={(info) => {
          info.jsEvent.preventDefault();
          const dados = info.event.extendedProps.dados as EventoAgenda | undefined;
          if (dados) setSeleccionado(dados);
        }}
        noEventsText="Sem marcações neste período."
        // Na lista o texto quebra linha (nomes longos no telemóvel); na grelha fica limitado ao bloco.
        eventContent={(arg) => {
          const lista = arg.view.type.startsWith("list");
          return (
            <span
              className={`block h-full overflow-hidden px-1 py-0.5 leading-tight ${lista ? "whitespace-normal" : ""}`}
            >
              {arg.timeText ? <span className="block text-xs tabular-nums opacity-80">{arg.timeText}</span> : null}
              <span className={`block font-medium ${lista ? "" : "line-clamp-2 text-xs"}`}>{arg.event.title}</span>
            </span>
          );
        }}
      />
      <AppointmentSheet
        evento={seleccionado}
        onClose={() => setSeleccionado(null)}
        onChanged={() => {
          setSeleccionado(null);
          recarregar();
        }}
      />
    </div>
  );
}
