import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { PageTitle } from "@/components/layout/app-shell";
import { PdfButton } from "@/components/proposals/proposal-actions";
import { ProposalView } from "@/components/proposals/proposal-view";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/server/auth/session";
import { db } from "@/server/db/client";
import { getProposal } from "@/server/services/proposals";

export const metadata = { title: "Proposta" };

export default async function PropostaAdminPage({ params }: PageProps<"/admin/propostas/[id]">) {
  await requireRole("admin");
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const p = await getProposal(db, { role: "admin" }, id);
  if (!p) notFound();
  return (
    <>
      <Button variant="ghost" size="sm" asChild className="mb-2 -ml-2">
        <Link href="/admin/propostas">
          <ArrowLeft aria-hidden /> Propostas
        </Link>
      </Button>
      <PageTitle title={`Proposta ${p.numero}`} />
      <ProposalView p={p} accoes={<PdfButton id={p.id} />} />
    </>
  );
}
