/**
 * Amostra dos componentes com a paleta da marca, para validação visual (página /admin/design).
 * É renderizada duas vezes: uma com os tokens claros e outra dentro de `.dark`.
 */
import { AlertTriangle, CheckCircle2, Info } from "lucide-react";
import { AppointmentStatusBadge, ProposalStatusBadge, RequestStatusBadge } from "@/components/status-badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatKz } from "@/lib/format";
import { cn } from "@/lib/utils";
import { estadoMarcacaoEnum, estadoPedidoEnum, estadoPropostaEnum } from "@/server/db/schema/enums";

const SWATCHES = [
  ["bg-primary text-primary-foreground", "primary"],
  ["bg-accent text-accent-foreground", "accent"],
  ["bg-navy text-navy-foreground", "navy"],
  ["bg-secondary text-secondary-foreground", "secondary"],
  ["bg-muted text-muted-foreground", "muted"],
  ["bg-destructive/10 text-destructive", "destructive"],
  ["bg-success text-success-foreground", "success"],
  ["bg-info text-info-foreground", "info"],
  ["bg-warning text-warning-foreground", "warning"],
] as const;

const CHARTS = ["bg-chart-1", "bg-chart-2", "bg-chart-3", "bg-chart-4", "bg-chart-5"] as const;

export function DesignShowcase({ mode }: { mode: "light" | "dark" }) {
  const sufixo = mode;
  return (
    <section
      aria-label={mode === "dark" ? "Modo escuro" : "Modo claro"}
      className={cn(
        "space-y-6 rounded-xl border bg-background p-4 text-foreground sm:p-6",
        mode === "dark" ? "dark" : "light",
      )}
    >
      <h2 className="text-lg font-semibold">{mode === "dark" ? "Modo escuro" : "Modo claro"}</h2>

      <div>
        <h3 className="mb-2 text-sm font-medium text-muted-foreground">Cores</h3>
        <ul className="grid grid-cols-3 gap-2 text-xs">
          {SWATCHES.map(([cls, nome]) => (
            <li key={nome} className={cn("rounded-md p-3 font-medium", cls)}>
              {nome}
            </li>
          ))}
        </ul>
        <div className="mt-2 flex gap-2" aria-label="Cores dos gráficos">
          {CHARTS.map((c, i) => (
            <span key={c} className={cn("h-6 flex-1 rounded", c)} title={`chart-${i + 1}`} />
          ))}
        </div>
        <p className="mt-3 text-sm">
          Texto normal com{" "}
          <a className="font-medium text-brand underline underline-offset-4" href="#design">
            ligação em destaque (text-brand)
          </a>
          .
        </p>
      </div>

      <div className="space-y-2">
        <h3 className="text-sm font-medium text-muted-foreground">Botões</h3>
        <div className="flex flex-wrap gap-2">
          <Button>Principal</Button>
          <Button variant="secondary">Secundário</Button>
          <Button variant="outline">Contorno</Button>
          <Button variant="ghost">Fantasma</Button>
          <Button variant="destructive">Eliminar</Button>
          <Button variant="link">Ligação</Button>
          <Button disabled>Desactivado</Button>
        </div>
      </div>

      <div className="space-y-2">
        <h3 className="text-sm font-medium text-muted-foreground">Estados</h3>
        <div className="flex flex-wrap gap-2">
          {estadoMarcacaoEnum.enumValues.map((e) => (
            <AppointmentStatusBadge key={e} estado={e} />
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {estadoPedidoEnum.enumValues.map((e) => (
            <RequestStatusBadge key={e} estado={e} />
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {estadoPropostaEnum.enumValues.map((e) => (
            <ProposalStatusBadge key={e} estado={e} />
          ))}
          <Badge>Primária</Badge>
          <Badge variant="outline">Contorno</Badge>
        </div>
      </div>

      <div className="space-y-3">
        <h3 className="text-sm font-medium text-muted-foreground">Alertas</h3>
        <Alert>
          <Info aria-hidden />
          <AlertTitle>Informação</AlertTitle>
          <AlertDescription>A sua reunião foi registada e aguarda confirmação.</AlertDescription>
        </Alert>
        <Alert className="border-transparent bg-success text-success-foreground">
          <CheckCircle2 aria-hidden />
          <AlertTitle>Sucesso</AlertTitle>
          <AlertDescription className="text-success-foreground">Proposta aceite.</AlertDescription>
        </Alert>
        <Alert className="border-transparent bg-warning text-warning-foreground">
          <AlertTriangle aria-hidden />
          <AlertTitle>Aviso</AlertTitle>
          <AlertDescription className="text-warning-foreground">O documento expira dentro de 3 dias.</AlertDescription>
        </Alert>
        <Alert variant="destructive">
          <AlertTriangle aria-hidden />
          <AlertTitle>Erro</AlertTitle>
          <AlertDescription>Este horário acabou de ser ocupado.</AlertDescription>
        </Alert>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardDescription>Receita estimada</CardDescription>
            <CardTitle className="text-2xl">{formatKz(366000)}</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">Propostas aceites este mês</CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Formulário</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor={`design-email-${sufixo}`}>E-mail</Label>
              <Input id={`design-email-${sufixo}`} placeholder="nome@empresa.ao" />
            </div>
            <div className="flex items-center gap-2">
              <Checkbox id={`design-check-${sufixo}`} defaultChecked />
              <Label htmlFor={`design-check-${sufixo}`}>Aceito os termos</Label>
            </div>
            <div className="flex items-center gap-2">
              <Switch id={`design-switch-${sufixo}`} defaultChecked />
              <Label htmlFor={`design-switch-${sufixo}`}>Serviço activo</Label>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="tabela">
        <TabsList>
          <TabsTrigger value="tabela">Tabela</TabsTrigger>
          <TabsTrigger value="carregamento">Carregamento</TabsTrigger>
        </TabsList>
        <TabsContent value="tabela">
          <div className="rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Cliente</TableHead>
                  <TableHead>Serviço</TableHead>
                  <TableHead>Estado</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell>Comercial Kimpa Vita</TableCell>
                  <TableCell>Planos de negócio</TableCell>
                  <TableCell>
                    <AppointmentStatusBadge estado="confirmada" />
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableCell>Hotel Encoje Uíge</TableCell>
                  <TableCell>Recursos humanos</TableCell>
                  <TableCell>
                    <AppointmentStatusBadge estado="pendente" />
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        </TabsContent>
        <TabsContent value="carregamento" className="space-y-2">
          <Skeleton className="h-6 w-1/2" />
          <Skeleton className="h-20 w-full" />
        </TabsContent>
      </Tabs>
    </section>
  );
}
