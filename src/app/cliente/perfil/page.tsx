import { ClientForm } from "@/components/clients/client-form";
import { PageTitle } from "@/components/layout/app-shell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDateTime } from "@/lib/format";
import { requireClient } from "@/server/auth/session";
import { db } from "@/server/db/client";
import { getClientDetail } from "@/server/services/clients";

export const metadata = { title: "Perfil" };

export default async function PerfilPage() {
  const ctx = await requireClient();
  const detalhe = await getClientDetail(db, ctx.clientId);
  if (!detalhe) return null;
  const f = detalhe.ficha;

  return (
    <>
      <PageTitle title="O meu perfil" description="Mantenha os seus dados de contacto actualizados." />
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <Card>
          <CardHeader>
            <CardTitle>
              <h2>Dados pessoais e da empresa</h2>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ClientForm
              modo="proprio"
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
        <Card className="h-fit">
          <CardHeader>
            <CardTitle>
              <h2>Conta e privacidade</h2>
            </CardTitle>
            <CardDescription>Lei n.º 22/11 — Protecção de Dados Pessoais</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <p>
              <span className="text-muted-foreground">E-mail de acesso:</span> <strong>{f.email}</strong>
            </p>
            <p>
              <span className="text-muted-foreground">Consentimento registado em:</span>{" "}
              <strong>{formatDateTime(f.consentimentoEm)}</strong>
            </p>
            <p className="text-muted-foreground">
              Para mudar o e-mail, a palavra-passe ou pedir a eliminação dos dados, contacte a administração.
            </p>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
