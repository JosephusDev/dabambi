import Link from "next/link";
import { PageTitle } from "@/components/layout/app-shell";
import { ProposalsTable } from "@/components/proposals/proposals-table";
import { Button } from "@/components/ui/button";
import { ESTADO_PROPOSTA_LABEL } from "@/lib/labels";
import { requireRole, requireStaff } from "@/server/auth/session";
import { db } from "@/server/db/client";
import { estadoPropostaEnum } from "@/server/db/schema";
import type { EstadoProposta } from "@/server/db/schema/enums";
import { listProposalsForStaff } from "@/server/services/proposals";

export const metadata = { title: "Propostas" };

const ehEstado = (v: unknown): v is EstadoProposta =>
  typeof v === "string" && (estadoPropostaEnum.enumValues as readonly string[]).includes(v);

export default async function AdminPropostasPage({ searchParams }: PageProps<"/admin/propostas">) {
  await requireRole("admin");
  const ctx = await requireStaff();
  const sp = await searchParams;
  const estado = ehEstado(sp.estado) ? sp.estado : undefined;
  const propostas = await listProposalsForStaff(db, ctx, estado);
  return (
    <>
      <PageTitle title="Propostas" description="Todas as propostas da consultoria." />
      <nav aria-label="Filtrar por estado" className="mb-4 flex flex-wrap gap-2">
        <Button size="sm" variant={!estado ? "default" : "outline"} asChild>
          <Link href="/admin/propostas">Todas</Link>
        </Button>
        {estadoPropostaEnum.enumValues.map((v) => (
          <Button key={v} size="sm" variant={estado === v ? "default" : "outline"} asChild>
            <Link href={`/admin/propostas?estado=${v}`}>{ESTADO_PROPOSTA_LABEL[v]}</Link>
          </Button>
        ))}
      </nav>
      <ProposalsTable data={propostas} base="/admin/propostas" mostrarConsultor />
    </>
  );
}
