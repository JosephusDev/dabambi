import { PageTitle } from "@/components/layout/app-shell";
import { NewRequestDialog } from "@/components/requests/new-request-dialog";
import { RequestTimeline } from "@/components/requests/request-timeline";
import { RequestStatusBadge } from "@/components/status-badge";
import { Card, CardContent } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { formatDate } from "@/lib/format";
import { requireClient } from "@/server/auth/session";
import { db } from "@/server/db/client";
import { listActiveServices } from "@/server/services/catalog";
import { listClientRequests } from "@/server/services/requests";

export const metadata = { title: "Pedidos" };

export default async function PedidosPage() {
  const ctx = await requireClient();
  const [pedidos, servicos] = await Promise.all([listClientRequests(db, ctx.clientId), listActiveServices(db)]);

  return (
    <>
      <PageTitle
        title="Os meus pedidos"
        description="Acompanhe cada pedido: recebido → em análise → proposta enviada → em execução → concluído."
        actions={<NewRequestDialog modo="cliente" servicos={servicos} />}
      />
      {pedidos.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>Ainda não tem pedidos</EmptyTitle>
            <EmptyDescription>
              Crie um pedido ou marque uma reunião: o consultor regista o pedido por si.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <ul className="grid gap-4">
          {pedidos.map((p) => (
            <li key={p.id}>
              <Card>
                <CardContent className="space-y-4 p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold">{p.titulo}</p>
                      <p className="text-sm text-muted-foreground">
                        Criado em {formatDate(p.criadoEm)}
                        {p.servico ? ` · ${p.servico}` : ""}
                        {p.consultor ? ` · ${p.consultor}` : ""}
                      </p>
                    </div>
                    <RequestStatusBadge estado={p.estado} />
                  </div>
                  <RequestTimeline estado={p.estado} eventos={p.eventos} />
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
