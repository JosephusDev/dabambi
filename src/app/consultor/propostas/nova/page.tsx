import { z } from "zod";
import { PageTitle } from "@/components/layout/app-shell";
import { ProposalEditor } from "@/components/proposals/proposal-editor";
import { addDays, todayInLuanda } from "@/lib/time";
import { requireConsultant } from "@/server/auth/session";
import { db } from "@/server/db/client";
import { listActiveServices } from "@/server/services/catalog";
import { getClientDetail } from "@/server/services/clients";

export const metadata = { title: "Nova proposta" };

export default async function NovaPropostaPage({ searchParams }: PageProps<"/consultor/propostas/nova">) {
  await requireConsultant();
  const { cliente } = await searchParams;
  const servicos = await listActiveServices(db);
  // ?cliente=<id> (vindo da ficha do cliente) pré-selecciona o cliente.
  const detalhe =
    typeof cliente === "string" && z.uuid().safeParse(cliente).success ? await getClientDetail(db, cliente) : null;
  const primeiro = servicos[0];

  return (
    <>
      <PageTitle title="Nova proposta" description="O número PROP-AAAA-NNNN é atribuído ao guardar." />
      <ProposalEditor
        servicos={servicos}
        clienteInicial={
          detalhe
            ? {
                id: detalhe.ficha.id,
                nome: detalhe.ficha.nomeEmpresa ?? detalhe.ficha.nome,
                detalhe: detalhe.ficha.email,
              }
            : null
        }
        inicial={{
          clientId: detalhe?.ficha.id ?? "",
          requestId: "",
          validade: addDays(todayInLuanda(), 30),
          observacoes: "",
          itens: primeiro
            ? [{ serviceId: primeiro.id, quantidade: 1, precoUnitario: primeiro.precoReferencia, desconto: "0" }]
            : [],
        }}
      />
    </>
  );
}
