import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { PageTitle } from "@/components/layout/app-shell";
import { ProposalEditor } from "@/components/proposals/proposal-editor";
import { requireConsultant } from "@/server/auth/session";
import { db } from "@/server/db/client";
import { listActiveServices } from "@/server/services/catalog";
import { getProposal } from "@/server/services/proposals";

export const metadata = { title: "Editar proposta" };

export default async function EditarPropostaPage({ params }: PageProps<"/consultor/propostas/[id]/editar">) {
  const ctx = await requireConsultant();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const [p, servicos] = await Promise.all([
    getProposal(db, { role: "consultor", consultantId: ctx.consultantId }, id),
    listActiveServices(db),
  ]);
  if (!p) notFound();
  if (p.estado !== "rascunho") redirect(`/consultor/propostas/${id}`);
  return (
    <>
      <PageTitle title={`Editar ${p.numero}`} description="Só os rascunhos podem ser editados." />
      <ProposalEditor
        propostaId={p.id}
        servicos={servicos}
        clienteInicial={{ id: p.clientId, nome: p.empresa ?? p.cliente, detalhe: p.clienteEmail }}
        inicial={{
          clientId: p.clientId,
          requestId: p.requestId ?? "",
          validade: p.validade,
          observacoes: p.observacoes ?? "",
          itens: p.itens.map((i) => ({
            serviceId: i.serviceId,
            quantidade: i.quantidade,
            precoUnitario: i.precoUnitario,
            desconto: i.desconto,
          })),
        }}
      />
    </>
  );
}
