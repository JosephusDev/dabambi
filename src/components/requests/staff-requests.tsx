/**
 * Lista de pedidos para a equipa (consultor e admin), com filtro por fase.
 */
import Link from "next/link";
import { PageTitle } from "@/components/layout/app-shell";
import { RequestStatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { ESTADO_PEDIDO_LABEL } from "@/lib/labels";
import { ESTADOS_PEDIDO } from "@/lib/validations/workflow";
import { db } from "@/server/db/client";
import type { EstadoPedido } from "@/server/db/schema/enums";
import { listActiveServices } from "@/server/services/catalog";
import { listRequestsForStaff, type StaffCtx } from "@/server/services/requests";
import { NewRequestDialog } from "./new-request-dialog";
import { RequestStatusDialog } from "./request-status-dialog";
import { RequestTimeline } from "./request-timeline";

export async function StaffRequests({ ctx, base, estado }: { ctx: StaffCtx; base: string; estado?: EstadoPedido }) {
  const [pedidos, servicos] = await Promise.all([listRequestsForStaff(db, ctx, estado), listActiveServices(db)]);
  const fichaBase = ctx.role === "admin" ? "/admin/clientes" : "/consultor/clientes";

  return (
    <>
      <PageTitle
        title="Pedidos"
        description={
          ctx.role === "admin"
            ? "Todos os pedidos dos clientes e a fase em que estão."
            : "Pedidos atribuídos a si e os que ainda não têm responsável."
        }
        actions={<NewRequestDialog modo="equipa" servicos={servicos} />}
      />
      <nav aria-label="Filtrar por fase" className="mb-4 flex flex-wrap gap-2">
        <Button size="sm" variant={!estado ? "default" : "outline"} asChild>
          <Link href={base}>Todos</Link>
        </Button>
        {ESTADOS_PEDIDO.map((e) => (
          <Button key={e} size="sm" variant={estado === e ? "default" : "outline"} asChild>
            <Link href={`${base}?estado=${e}`}>{ESTADO_PEDIDO_LABEL[e]}</Link>
          </Button>
        ))}
      </nav>
      {pedidos.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>Sem pedidos</EmptyTitle>
            <EmptyDescription>Os pedidos feitos pelos clientes (ou registados por si) aparecem aqui.</EmptyDescription>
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
                        <Link href={`${fichaBase}/${p.clientId}`} className="text-brand-blue hover:underline">
                          {p.empresa ?? p.cliente}
                        </Link>
                        {p.servico ? ` · ${p.servico}` : ""} ·{" "}
                        {p.consultor ? `Responsável: ${p.consultor}` : "Sem responsável"}
                      </p>
                      {p.descricao ? <p className="mt-1 text-sm">{p.descricao}</p> : null}
                    </div>
                    <div className="flex items-center gap-2">
                      <RequestStatusBadge estado={p.estado} />
                      {p.estado !== "concluido" ? (
                        <RequestStatusDialog id={p.id} titulo={p.titulo} estado={p.estado} />
                      ) : null}
                    </div>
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

export function parseEstadoPedido(v: unknown): EstadoPedido | undefined {
  return typeof v === "string" && (ESTADOS_PEDIDO as readonly string[]).includes(v) ? (v as EstadoPedido) : undefined;
}
