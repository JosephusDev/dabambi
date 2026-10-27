/**
 * Detalhe de uma proposta (Server Component), igual para equipa e cliente.
 */
import type { ReactNode } from "react";
import { ProposalStatusBadge } from "@/components/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDate, formatDateTime, formatKz } from "@/lib/format";
import { fromCents, lineTotalCents } from "@/lib/money";
import type { PropostaDetalhe } from "@/server/services/proposals";

export function ProposalView({ p, accoes }: { p: PropostaDetalhe; accoes?: ReactNode }) {
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
      <Card>
        <CardHeader>
          <CardTitle className="flex flex-wrap items-center gap-3">
            <h2 className="text-xl tabular-nums">{p.numero}</h2>
            <ProposalStatusBadge estado={p.estado} />
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <dl className="grid gap-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-muted-foreground">Cliente</dt>
              <dd className="font-medium">{p.empresa ?? p.cliente}</dd>
              {p.nif ? <dd className="text-muted-foreground">NIF {p.nif}</dd> : null}
            </div>
            <div>
              <dt className="text-muted-foreground">Consultor</dt>
              <dd className="font-medium">{p.consultor}</dd>
              <dd className="text-muted-foreground">{p.especialidade}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Validade</dt>
              <dd className="font-medium">{formatDate(`${p.validade}T12:00:00Z`)}</dd>
            </div>
            {p.pedido ? (
              <div>
                <dt className="text-muted-foreground">Pedido</dt>
                <dd className="font-medium">{p.pedido}</dd>
              </div>
            ) : null}
          </dl>
          <div className="overflow-x-auto rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Serviço</TableHead>
                  <TableHead className="text-right">Qtd.</TableHead>
                  <TableHead className="text-right">Preço unit.</TableHead>
                  <TableHead className="text-right">Desc.</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {p.itens.map((i) => (
                  <TableRow key={i.id}>
                    <TableCell>{i.descricao}</TableCell>
                    <TableCell className="text-right tabular-nums">{i.quantidade}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatKz(i.precoUnitario)}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {Number(i.desconto) > 0 ? `${Number(i.desconto)} %` : "—"}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatKz(fromCents(lineTotalCents(i.quantidade, i.precoUnitario, i.desconto)))}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
              <TableFooter>
                <TableRow>
                  <TableCell colSpan={4} className="text-right font-semibold">
                    Total
                  </TableCell>
                  <TableCell className="text-right text-base font-bold tabular-nums">{formatKz(p.total)}</TableCell>
                </TableRow>
              </TableFooter>
            </Table>
          </div>
          {p.observacoes ? (
            <div className="rounded-lg border-l-4 border-primary bg-accent/50 p-3 text-sm">
              <p className="font-medium">Observações</p>
              <p className="whitespace-pre-wrap">{p.observacoes}</p>
            </div>
          ) : null}
        </CardContent>
      </Card>
      <aside className="space-y-4">
        <Card>
          <CardContent className="space-y-3 p-5 text-sm">
            <p>
              <span className="text-muted-foreground">Criada:</span> {formatDateTime(p.criadoEm)}
            </p>
            {p.enviadaEm ? (
              <p>
                <span className="text-muted-foreground">Enviada:</span> {formatDateTime(p.enviadaEm)}
              </p>
            ) : null}
            {p.respondidaEm ? (
              <p>
                <span className="text-muted-foreground">Respondida:</span> {formatDateTime(p.respondidaEm)}
              </p>
            ) : null}
            {accoes ? <div className="grid gap-2 border-t pt-4">{accoes}</div> : null}
          </CardContent>
        </Card>
      </aside>
    </div>
  );
}
