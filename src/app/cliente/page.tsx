import { Bell, CalendarDays, CalendarPlus, ListChecks } from "lucide-react";
import Link from "next/link";
import { PageTitle } from "@/components/layout/app-shell";
import { AppointmentStatusBadge, RequestStatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { formatDate, formatDateTime } from "@/lib/format";
import { MODALIDADE_LABEL } from "@/lib/labels";
import { requireClient } from "@/server/auth/session";
import { db } from "@/server/db/client";
import { getClientDashboard } from "@/server/services/client-dashboard";

export default async function ClientePainelPage() {
  const ctx = await requireClient();
  const { proximas, pedidos, avisos } = await getClientDashboard(db, ctx);
  const primeiroNome = ctx.name.split(" ")[0];

  return (
    <>
      <PageTitle
        title={`Olá, ${primeiroNome}`}
        description="Resumo das suas reuniões, pedidos e avisos."
        actions={
          <Button asChild>
            <Link href="/cliente/marcar">
              <CalendarPlus aria-hidden /> Marcar reunião
            </Link>
          </Button>
        }
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CalendarDays className="size-5 text-brand" aria-hidden />
              <h2>Próximas reuniões</h2>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {proximas.length === 0 ? (
              <Empty>
                <EmptyHeader>
                  <EmptyTitle>Não tem reuniões marcadas</EmptyTitle>
                  <EmptyDescription>Marque uma reunião com um consultor em poucos passos.</EmptyDescription>
                </EmptyHeader>
                <EmptyContent>
                  <Button asChild size="sm">
                    <Link href="/cliente/marcar">Marcar agora</Link>
                  </Button>
                </EmptyContent>
              </Empty>
            ) : (
              <ul className="divide-y">
                {proximas.map((m) => (
                  <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                    <div>
                      <p className="font-medium">{m.servico}</p>
                      <p className="text-sm text-muted-foreground">
                        {formatDateTime(m.inicio)} · {m.consultor} · {MODALIDADE_LABEL[m.modalidade]}
                      </p>
                    </div>
                    <AppointmentStatusBadge estado={m.estado} />
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ListChecks className="size-5 text-brand" aria-hidden />
              <h2>Estado dos pedidos</h2>
            </CardTitle>
            <CardDescription>Os seus pedidos mais recentes.</CardDescription>
          </CardHeader>
          <CardContent>
            {pedidos.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Ainda não tem pedidos. Depois de uma reunião, o consultor regista o seu pedido aqui.
              </p>
            ) : (
              <ul className="divide-y">
                {pedidos.map((p) => (
                  <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                    <div>
                      <p className="font-medium">{p.titulo}</p>
                      <p className="text-sm text-muted-foreground">Actualizado em {formatDate(p.atualizadoEm)}</p>
                    </div>
                    <RequestStatusBadge estado={p.estado} />
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="size-5 text-brand" aria-hidden />
              <h2>Avisos</h2>
            </CardTitle>
            <CardDescription>Notificações por ler.</CardDescription>
          </CardHeader>
          <CardContent>
            {avisos.length === 0 ? (
              <Empty className="p-4">
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <Bell aria-hidden />
                  </EmptyMedia>
                  <EmptyDescription>Está tudo em dia.</EmptyDescription>
                </EmptyHeader>
              </Empty>
            ) : (
              <ul className="divide-y">
                {avisos.map((a) => (
                  <li key={a.id} className="py-3">
                    {a.link ? (
                      <Link href={a.link} className="font-medium text-brand underline-offset-4 hover:underline">
                        {a.titulo}
                      </Link>
                    ) : (
                      <span className="font-medium">{a.titulo}</span>
                    )}
                    <p className="text-sm text-muted-foreground">{formatDateTime(a.criadoEm)}</p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
