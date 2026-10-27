import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { ClientForm } from "@/components/clients/client-form";
import { ClientHistory } from "@/components/clients/client-history";
import { ClientSummary } from "@/components/clients/client-summary";
import { PageTitle } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireRole } from "@/server/auth/session";
import { db } from "@/server/db/client";
import { getClientDetail } from "@/server/services/clients";

export const metadata = { title: "Ficha do cliente" };

export default async function AdminClienteFichaPage({ params }: PageProps<"/admin/clientes/[id]">) {
  await requireRole("admin");
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const detalhe = await getClientDetail(db, id);
  if (!detalhe) notFound();
  const f = detalhe.ficha;

  return (
    <>
      <Button variant="ghost" size="sm" asChild className="mb-2 -ml-2">
        <Link href="/admin/clientes">
          <ArrowLeft aria-hidden /> Clientes
        </Link>
      </Button>
      <PageTitle title={f.nomeEmpresa ?? f.nome} description="Ficha do cliente e histórico." />
      <div className="grid gap-6">
        <ClientSummary ficha={f} />
        <ClientHistory detalhe={detalhe} />
        <Card>
          <CardHeader>
            <CardTitle>
              <h2>Editar dados</h2>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ClientForm
              modo="admin"
              clientId={f.id}
              valores={{
                nome: f.nome,
                telefone: f.telefone ?? "",
                tipo: f.tipo,
                nomeEmpresa: f.nomeEmpresa ?? "",
                nif: f.nif ?? "",
                endereco: f.endereco ?? "",
                provincia: f.provincia ?? "",
              }}
            />
          </CardContent>
        </Card>
      </div>
    </>
  );
}
