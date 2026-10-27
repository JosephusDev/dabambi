import { ArrowLeft, FilePlus } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { ClientHistory } from "@/components/clients/client-history";
import { ClientSummary } from "@/components/clients/client-summary";
import { PageTitle } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { requireConsultant } from "@/server/auth/session";
import { db } from "@/server/db/client";
import { getClientDetail } from "@/server/services/clients";

export const metadata = { title: "Ficha do cliente" };

/** O consultor consulta a ficha (só leitura); a edição é feita pela administração. */
export default async function ConsultorClienteFichaPage({ params }: PageProps<"/consultor/clientes/[id]">) {
  await requireConsultant();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const detalhe = await getClientDetail(db, id);
  if (!detalhe) notFound();

  return (
    <>
      <Button variant="ghost" size="sm" asChild className="mb-2 -ml-2">
        <Link href="/consultor/clientes">
          <ArrowLeft aria-hidden /> Clientes
        </Link>
      </Button>
      <PageTitle
        title={detalhe.ficha.nomeEmpresa ?? detalhe.ficha.nome}
        description="Ficha do cliente e histórico."
        actions={
          <Button asChild>
            <Link href={`/consultor/propostas/nova?cliente=${detalhe.ficha.id}`}>
              <FilePlus aria-hidden /> Nova proposta
            </Link>
          </Button>
        }
      />
      <div className="grid gap-6">
        <ClientSummary ficha={detalhe.ficha} />
        <ClientHistory detalhe={detalhe} />
      </div>
    </>
  );
}
