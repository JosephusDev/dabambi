/**
 * Painel de gestão (RF11): indicadores-chave e gráficos, com agregações feitas em SQL.
 */
import { CalendarDays, FileSignature, Star, Users, Wallet } from "lucide-react";
import Link from "next/link";
import { MarcacoesMensais, PorConsultor, PorServico, ReceitaMensal } from "@/components/admin/dashboard-charts";
import { PageTitle } from "@/components/layout/app-shell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatKzInteiro } from "@/lib/format";
import { requireRole } from "@/server/auth/session";
import { db } from "@/server/db/client";
import { getDashboard } from "@/server/services/dashboard";

export const metadata = { title: "Painel" };

function Indicador({
  titulo,
  valor,
  detalhe,
  icon: Icon,
  href,
}: {
  titulo: string;
  valor: string;
  detalhe: string;
  icon: typeof Users;
  href: string;
}) {
  return (
    <Link href={href} className="rounded-xl focus-visible:outline-2 focus-visible:outline-ring">
      <Card className="h-full transition-shadow hover:shadow-md">
        <CardHeader className="pb-2">
          <CardDescription className="flex items-center justify-between">
            {titulo}
            <Icon className="size-4 text-brand-blue" aria-hidden />
          </CardDescription>
          <CardTitle className="text-2xl font-bold tabular-nums xl:text-[1.6rem]">{valor}</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">{detalhe}</CardContent>
      </Card>
    </Link>
  );
}

export default async function AdminPainelPage() {
  await requireRole("admin");
  const { kpis, mensal, porServico, porConsultor } = await getDashboard(db);
  const k = kpis ?? {
    clientes: 0,
    clientes_mes: 0,
    marcacoes_semana: 0,
    pendentes_confirmacao: 0,
    propostas_pendentes: 0,
    receita_total: "0",
    receita_mes: "0",
    feedback_media: null,
    feedback_total: 0,
  };

  return (
    <>
      <PageTitle
        title="Painel de gestão"
        description="Indicadores da consultoria (meses e semanas na hora de Luanda)."
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <Indicador
          titulo="Clientes"
          valor={String(k.clientes)}
          detalhe={`${k.clientes_mes} novos este mês`}
          icon={Users}
          href="/admin/clientes"
        />
        <Indicador
          titulo="Marcações da semana"
          valor={String(k.marcacoes_semana)}
          detalhe={`${k.pendentes_confirmacao} por confirmar`}
          icon={CalendarDays}
          href="/admin/marcacoes"
        />
        <Indicador
          titulo="Propostas pendentes"
          valor={String(k.propostas_pendentes)}
          detalhe="Enviadas, a aguardar resposta"
          icon={FileSignature}
          href="/admin/propostas?estado=enviada"
        />
        <Indicador
          titulo="Receita estimada"
          valor={formatKzInteiro(k.receita_total)}
          detalhe={`${formatKzInteiro(k.receita_mes)} este mês (propostas aceites)`}
          icon={Wallet}
          href="/admin/propostas?estado=aceite"
        />
        <Indicador
          titulo="Satisfação"
          valor={k.feedback_media ? `${Number(k.feedback_media).toLocaleString("pt-AO")} / 5` : "—"}
          detalhe={`${k.feedback_total} avaliação(ões)`}
          icon={Star}
          href="/admin/feedback"
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>
              <h2>Marcações por mês</h2>
            </CardTitle>
            <CardDescription>Últimos 12 meses, sem as canceladas.</CardDescription>
          </CardHeader>
          <CardContent>
            <MarcacoesMensais dados={mensal} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>
              <h2>Receita aceite por mês</h2>
            </CardTitle>
            <CardDescription>Soma das propostas aceites, pelo mês da aceitação.</CardDescription>
          </CardHeader>
          <CardContent>
            <ReceitaMensal dados={mensal} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>
              <h2>Marcações por serviço</h2>
            </CardTitle>
            <CardDescription>Últimos 12 meses.</CardDescription>
          </CardHeader>
          <CardContent>
            <PorServico dados={porServico} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>
              <h2>Marcações por consultor</h2>
            </CardTitle>
            <CardDescription>Últimos 12 meses: concluídas e por realizar.</CardDescription>
          </CardHeader>
          <CardContent>
            <PorConsultor dados={porConsultor} />
          </CardContent>
        </Card>
      </div>
    </>
  );
}
