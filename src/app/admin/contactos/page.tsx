/**
 * Pedidos de contacto recebidos pelo site (RF01), com paginação e filtro no servidor.
 */
import { Inbox } from "lucide-react";
import Link from "next/link";
import { ContactStatusSelect } from "@/components/admin/contact-status-select";
import { PageTitle } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDateTime } from "@/lib/format";
import { ESTADO_CONTACTO_LABEL } from "@/lib/labels";
import { cn } from "@/lib/utils";
import { requireRole } from "@/server/auth/session";
import { db } from "@/server/db/client";
import { estadoContactoEnum } from "@/server/db/schema";
import type { EstadoContacto } from "@/server/db/schema/enums";
import { listContactRequests } from "@/server/services/contacts";

export const metadata = { title: "Pedidos de contacto" };

function parseEstado(v: unknown): EstadoContacto | undefined {
  return typeof v === "string" && (estadoContactoEnum.enumValues as readonly string[]).includes(v)
    ? (v as EstadoContacto)
    : undefined;
}

export default async function ContactosAdminPage({ searchParams }: PageProps<"/admin/contactos">) {
  await requireRole("admin");
  const sp = await searchParams;
  const estado = parseEstado(sp.estado);
  const page = Math.max(1, Number(sp.pagina) || 1);
  const { rows, total, pageCount } = await listContactRequests(db, { page, estado });

  const href = (p: { estado?: EstadoContacto; pagina?: number }) => {
    const q = new URLSearchParams();
    if (p.estado) q.set("estado", p.estado);
    if (p.pagina && p.pagina > 1) q.set("pagina", String(p.pagina));
    const s = q.toString();
    return s ? `/admin/contactos?${s}` : "/admin/contactos";
  };

  return (
    <>
      <PageTitle title="Pedidos de contacto" description={`${total} pedido(s) recebido(s) pelo formulário do site.`} />

      <nav aria-label="Filtrar por estado" className="mb-4 flex flex-wrap gap-2">
        <Button size="sm" variant={!estado ? "default" : "outline"} asChild>
          <Link href={href({})}>Todos</Link>
        </Button>
        {estadoContactoEnum.enumValues.map((e) => (
          <Button key={e} size="sm" variant={estado === e ? "default" : "outline"} asChild>
            <Link href={href({ estado: e })} aria-current={estado === e ? "true" : undefined}>
              {ESTADO_CONTACTO_LABEL[e]}
            </Link>
          </Button>
        ))}
      </nav>

      {rows.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Inbox aria-hidden />
            </EmptyMedia>
            <EmptyTitle>Sem pedidos</EmptyTitle>
            <EmptyDescription>
              {estado
                ? "Não há pedidos neste estado."
                : "Quando alguém usar o formulário de contacto, o pedido aparece aqui."}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Data</TableHead>
                <TableHead>Contacto</TableHead>
                <TableHead className="min-w-64">Mensagem</TableHead>
                <TableHead>Estado</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="align-top whitespace-nowrap">{formatDateTime(r.criadoEm)}</TableCell>
                  <TableCell className="align-top">
                    <p className="font-medium">{r.nome}</p>
                    <a
                      href={`mailto:${r.email}`}
                      className="block text-sm text-brand underline-offset-4 hover:underline"
                    >
                      {r.email}
                    </a>
                    {r.telefone ? <p className="text-sm text-muted-foreground">{r.telefone}</p> : null}
                  </TableCell>
                  <TableCell className="align-top text-sm whitespace-pre-wrap">{r.mensagem}</TableCell>
                  <TableCell className="align-top">
                    <ContactStatusSelect id={r.id} estado={r.estado} nome={r.nome} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {pageCount > 1 ? (
        <nav aria-label="Paginação" className="mt-4 flex items-center justify-between gap-2 text-sm">
          <Button variant="outline" size="sm" asChild className={cn(page <= 1 && "pointer-events-none opacity-50")}>
            <Link href={href({ estado, pagina: page - 1 })} aria-disabled={page <= 1}>
              Anterior
            </Link>
          </Button>
          <span>
            Página {page} de {pageCount}
          </span>
          <Button
            variant="outline"
            size="sm"
            asChild
            className={cn(page >= pageCount && "pointer-events-none opacity-50")}
          >
            <Link href={href({ estado, pagina: page + 1 })} aria-disabled={page >= pageCount}>
              Seguinte
            </Link>
          </Button>
        </nav>
      ) : null}
    </>
  );
}
