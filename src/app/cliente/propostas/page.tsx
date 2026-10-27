import { PageTitle } from "@/components/layout/app-shell";
import { ClientProposalActions } from "@/components/proposals/proposal-actions";
import { ProposalStatusBadge } from "@/components/status-badge";
import { Card, CardContent } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { formatDate, formatKz } from "@/lib/format";
import { todayInLuanda } from "@/lib/time";
import { requireClient } from "@/server/auth/session";
import { db } from "@/server/db/client";
import { listClientProposals } from "@/server/services/proposals";

export const metadata = { title: "Propostas" };

export default async function ClientePropostasPage() {
  const ctx = await requireClient();
  const propostas = await listClientProposals(db, ctx.clientId);
  const hoje = todayInLuanda();
  return (
    <>
      <PageTitle title="As minhas propostas" description="Consulte, descarregue em PDF e responda às propostas." />
      {propostas.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>Ainda não recebeu propostas</EmptyTitle>
            <EmptyDescription>Depois da reunião, o consultor envia-lhe a proposta e ela aparece aqui.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <ul className="grid gap-4">
          {propostas.map((p) => (
            <li key={p.id}>
              <Card>
                <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold tabular-nums">{p.numero}</p>
                      <ProposalStatusBadge estado={p.estado} />
                    </div>
                    <p className="mt-1 text-2xl font-bold tabular-nums">{formatKz(p.total)}</p>
                    <p className="text-sm text-muted-foreground">
                      {p.consultor} · válida até {formatDate(`${p.validade}T12:00:00Z`)}
                    </p>
                  </div>
                  <ClientProposalActions id={p.id} numero={p.numero} estado={p.estado} expirada={p.validade < hoje} />
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
