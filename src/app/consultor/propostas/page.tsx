import { Plus } from "lucide-react";
import Link from "next/link";
import { PageTitle } from "@/components/layout/app-shell";
import { ProposalsTable } from "@/components/proposals/proposals-table";
import { Button } from "@/components/ui/button";
import { requireStaff } from "@/server/auth/session";
import { db } from "@/server/db/client";
import { listProposalsForStaff } from "@/server/services/proposals";

export const metadata = { title: "Propostas" };

export default async function ConsultorPropostasPage() {
  const ctx = await requireStaff();
  const propostas = await listProposalsForStaff(db, ctx);
  return (
    <>
      <PageTitle
        title="Propostas"
        description="As suas propostas: rascunhos, enviadas e respondidas pelos clientes."
        actions={
          <Button asChild>
            <Link href="/consultor/propostas/nova">
              <Plus aria-hidden /> Nova proposta
            </Link>
          </Button>
        }
      />
      <ProposalsTable data={propostas} base="/consultor/propostas" />
    </>
  );
}
