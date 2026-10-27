import { CalendarPlus, MapPin, Video } from "lucide-react";
import Link from "next/link";
import { PageTitle } from "@/components/layout/app-shell";
import { CancelAppointmentButton } from "@/components/scheduling/cancel-appointment-button";
import { FeedbackDialog } from "@/components/scheduling/feedback-dialog";
import { AppointmentStatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatDateTime, formatTime } from "@/lib/format";
import { MODALIDADE_LABEL } from "@/lib/labels";
import { cancelMyAppointmentAction } from "@/server/actions/scheduling";
import { requireClient } from "@/server/auth/session";
import { db } from "@/server/db/client";
import { listClientAppointments } from "@/server/services/appointments";
import { ratedAppointmentIds } from "@/server/services/feedback";

export const metadata = { title: "As minhas marcações" };

type Marcacao = Awaited<ReturnType<typeof listClientAppointments>>[number];

function Lista({
  itens,
  futuras,
  avaliadas = new Map(),
}: {
  itens: Marcacao[];
  futuras: boolean;
  /** appointmentId → nota já dada (RF15: uma avaliação por reunião). */
  avaliadas?: Map<string, number>;
}) {
  if (itens.length === 0) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyTitle>{futuras ? "Não tem reuniões marcadas" : "Ainda sem histórico"}</EmptyTitle>
          <EmptyDescription>
            {futuras
              ? "Escolha um serviço e um horário livre em poucos passos."
              : "As reuniões passadas aparecem aqui."}
          </EmptyDescription>
        </EmptyHeader>
        {futuras ? (
          <EmptyContent>
            <Button asChild size="sm">
              <Link href="/cliente/marcar">Marcar reunião</Link>
            </Button>
          </EmptyContent>
        ) : null}
      </Empty>
    );
  }
  return (
    <ul className="grid gap-3">
      {itens.map((m) => (
        <li key={m.id} className="flex flex-col gap-3 rounded-xl border bg-card p-4 sm:flex-row sm:items-center">
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-semibold">{m.servico}</p>
              <AppointmentStatusBadge estado={m.estado} />
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              {formatDateTime(m.inicio)}–{formatTime(m.fim)} · {m.consultor}
            </p>
            <p className="mt-1 flex items-center gap-1.5 text-sm">
              {m.modalidade === "videoconferencia" ? (
                <Video className="size-4 text-brand-blue" aria-hidden />
              ) : (
                <MapPin className="size-4 text-brand-blue" aria-hidden />
              )}
              {MODALIDADE_LABEL[m.modalidade]}
              {futuras && m.linkVideo && m.estado !== "pendente" ? (
                <a
                  href={m.linkVideo}
                  target="_blank"
                  rel="noopener"
                  className="ml-2 font-medium text-brand-blue underline"
                >
                  Entrar na videochamada<span className="sr-only"> (abre numa nova janela)</span>
                </a>
              ) : null}
            </p>
          </div>
          {futuras ? (
            <CancelAppointmentButton
              id={m.id}
              descricao={`${m.servico}, ${formatDateTime(m.inicio)}`}
              action={cancelMyAppointmentAction}
            />
          ) : null}
          {!futuras && m.estado === "concluida" ? (
            avaliadas.has(m.id) ? (
              <span className="text-sm text-muted-foreground">Avaliada: {avaliadas.get(m.id)}/5</span>
            ) : (
              <FeedbackDialog
                appointmentId={m.id}
                descricao={`${m.servico} com ${m.consultor}, ${formatDateTime(m.inicio)}`}
              />
            )
          ) : null}
        </li>
      ))}
    </ul>
  );
}

export default async function MarcacoesPage() {
  const ctx = await requireClient();
  const [proximas, anteriores, avaliadas] = await Promise.all([
    listClientAppointments(db, ctx.clientId, "proximas"),
    listClientAppointments(db, ctx.clientId, "anteriores"),
    ratedAppointmentIds(db, ctx.clientId),
  ]);

  return (
    <>
      <PageTitle
        title="As minhas marcações"
        actions={
          <Button asChild>
            <Link href="/cliente/marcar">
              <CalendarPlus aria-hidden /> Nova marcação
            </Link>
          </Button>
        }
      />
      <Tabs defaultValue="proximas">
        <TabsList>
          <TabsTrigger value="proximas">Próximas ({proximas.length})</TabsTrigger>
          <TabsTrigger value="anteriores">Anteriores ({anteriores.length})</TabsTrigger>
        </TabsList>
        <TabsContent value="proximas" className="mt-4">
          <Lista itens={proximas} futuras />
        </TabsContent>
        <TabsContent value="anteriores" className="mt-4">
          <Lista itens={anteriores} futuras={false} avaliadas={avaliadas} />
        </TabsContent>
      </Tabs>
    </>
  );
}
