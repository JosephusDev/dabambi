/**
 * Histórico do cliente (marcações, pedidos e propostas) — Server Component.
 */
import { AppointmentStatusBadge, ProposalStatusBadge, RequestStatusBadge } from "@/components/status-badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatDate, formatDateTime, formatKz } from "@/lib/format";
import { MODALIDADE_LABEL } from "@/lib/labels";
import type { getClientDetail } from "@/server/services/clients";

type Detalhe = NonNullable<Awaited<ReturnType<typeof getClientDetail>>>;

function Vazio({ texto }: { texto: string }) {
  return <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">{texto}</p>;
}

export function ClientHistory({ detalhe }: { detalhe: Detalhe }) {
  const { marcacoes, pedidos, propostas, totalConversas } = detalhe;
  return (
    <Tabs defaultValue="marcacoes">
      <TabsList className="flex-wrap">
        <TabsTrigger value="marcacoes">Marcações ({marcacoes.length})</TabsTrigger>
        <TabsTrigger value="pedidos">Pedidos ({pedidos.length})</TabsTrigger>
        <TabsTrigger value="propostas">Propostas ({propostas.length})</TabsTrigger>
        <TabsTrigger value="mensagens">Mensagens ({totalConversas})</TabsTrigger>
      </TabsList>

      <TabsContent value="marcacoes" className="mt-4">
        {marcacoes.length === 0 ? (
          <Vazio texto="Sem marcações." />
        ) : (
          <ul className="divide-y rounded-lg border">
            {marcacoes.map((m) => (
              <li key={m.id} className="flex flex-col gap-1 p-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="font-medium">{m.servico}</p>
                  <p className="text-sm text-muted-foreground">
                    {formatDateTime(m.inicio)} · {m.consultor} · {MODALIDADE_LABEL[m.modalidade]}
                  </p>
                  {m.resumoAtendimento ? (
                    <p className="mt-2 rounded-md bg-muted/60 p-2 text-sm">
                      <span className="font-medium">Atendimento: </span>
                      {m.resumoAtendimento}
                    </p>
                  ) : null}
                </div>
                <AppointmentStatusBadge estado={m.estado} />
              </li>
            ))}
          </ul>
        )}
      </TabsContent>

      <TabsContent value="pedidos" className="mt-4">
        {pedidos.length === 0 ? (
          <Vazio texto="Sem pedidos registados." />
        ) : (
          <ul className="divide-y rounded-lg border">
            {pedidos.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 p-4">
                <div>
                  <p className="font-medium">{p.titulo}</p>
                  <p className="text-sm text-muted-foreground">Actualizado em {formatDate(p.atualizadoEm)}</p>
                </div>
                <RequestStatusBadge estado={p.estado} />
              </li>
            ))}
          </ul>
        )}
      </TabsContent>

      <TabsContent value="propostas" className="mt-4">
        {propostas.length === 0 ? (
          <Vazio texto="Sem propostas." />
        ) : (
          <ul className="divide-y rounded-lg border">
            {propostas.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 p-4">
                <div>
                  <p className="font-medium tabular-nums">{p.numero}</p>
                  <p className="text-sm text-muted-foreground">
                    {formatDate(p.criadoEm)} · {formatKz(p.total)}
                  </p>
                </div>
                <ProposalStatusBadge estado={p.estado} />
              </li>
            ))}
          </ul>
        )}
      </TabsContent>

      <TabsContent value="mensagens" className="mt-4">
        <Vazio
          texto={
            totalConversas === 0
              ? "Sem conversas."
              : `${totalConversas} conversa(s). A troca de mensagens fica disponível na iteração 3.`
          }
        />
      </TabsContent>
    </Tabs>
  );
}
