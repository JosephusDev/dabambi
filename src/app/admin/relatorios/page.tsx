/**
 * Relatórios (RF12): pré-visualização no ecrã + exportação em PDF e Excel.
 * O formulário é um GET simples (funciona sem JavaScript); os ficheiros vêm de /api/relatorios.
 */
import { FileDown, FileSpreadsheet } from "lucide-react";
import { PageTitle } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatKz } from "@/lib/format";
import { DIA_REGEX, todayInLuanda } from "@/lib/time";
import { requireRole } from "@/server/auth/session";
import { db } from "@/server/db/client";
import { isBusinessError } from "@/server/services/errors";
import { buildReport, type Relatorio, TIPOS_RELATORIO, type TipoRelatorio } from "@/server/services/reports";

export const metadata = { title: "Relatórios" };

const NOMES: Record<TipoRelatorio, string> = {
  atendimentos: "Atendimentos (marcações)",
  clientes: "Clientes",
  propostas: "Propostas",
};

export default async function RelatoriosPage({ searchParams }: PageProps<"/admin/relatorios">) {
  await requireRole("admin");
  const sp = await searchParams;
  const hoje = todayInLuanda();
  const tipo = (TIPOS_RELATORIO as readonly string[]).includes(String(sp.tipo))
    ? (sp.tipo as TipoRelatorio)
    : "atendimentos";
  const de = typeof sp.de === "string" && DIA_REGEX.test(sp.de) ? sp.de : `${hoje.slice(0, 8)}01`;
  const ate = typeof sp.ate === "string" && DIA_REGEX.test(sp.ate) ? sp.ate : hoje;

  let relatorio: Relatorio | null = null;
  let erro: string | null = null;
  try {
    relatorio = await buildReport(db, tipo, de, ate);
  } catch (e) {
    if (!isBusinessError(e)) throw e;
    erro = e.message;
  }
  const qs = new URLSearchParams({ de, ate });

  return (
    <>
      <PageTitle
        title="Relatórios"
        description="Escolha o tipo e o período (máximo de 12 meses). Por omissão: o mês actual."
      />
      <Card>
        <CardContent className="pt-6">
          <form method="get" className="grid gap-4 sm:grid-cols-[1fr_180px_180px_auto] sm:items-end">
            <Field>
              <FieldLabel htmlFor="rel-tipo">Relatório</FieldLabel>
              <select
                id="rel-tipo"
                name="tipo"
                defaultValue={tipo}
                className="h-9 rounded-lg border border-input bg-transparent px-3 text-sm focus-visible:outline-2 focus-visible:outline-ring"
              >
                {TIPOS_RELATORIO.map((t) => (
                  <option key={t} value={t}>
                    {NOMES[t]}
                  </option>
                ))}
              </select>
            </Field>
            <Field>
              <FieldLabel htmlFor="rel-de">De</FieldLabel>
              <Input id="rel-de" name="de" type="date" defaultValue={de} max={hoje} />
            </Field>
            <Field>
              <FieldLabel htmlFor="rel-ate">Até</FieldLabel>
              <Input id="rel-ate" name="ate" type="date" defaultValue={ate} />
            </Field>
            <Button type="submit">Ver relatório</Button>
          </form>
        </CardContent>
      </Card>

      {erro ? (
        <p role="alert" className="mt-4 text-sm text-destructive">
          {erro}
        </p>
      ) : null}

      {relatorio ? (
        <Card className="mt-6">
          <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-4">
            <div>
              <CardTitle>
                <h2>{relatorio.titulo}</h2>
              </CardTitle>
              <CardDescription>{relatorio.periodo}</CardDescription>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" asChild>
                <a href={`/api/relatorios/${tipo}?formato=pdf&${qs}`}>
                  <FileDown aria-hidden /> Exportar PDF
                </a>
              </Button>
              <Button variant="outline" asChild>
                <a href={`/api/relatorios/${tipo}?formato=xlsx&${qs}`}>
                  <FileSpreadsheet aria-hidden /> Exportar Excel
                </a>
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-5">
            <dl className="flex flex-wrap gap-3">
              {relatorio.resumo.map((r) => (
                <div key={r.rotulo} className="rounded-lg bg-brand-blue-soft px-4 py-2">
                  <dt className="text-xs text-muted-foreground">{r.rotulo}</dt>
                  <dd className="text-lg font-semibold tabular-nums">{r.valor}</dd>
                </div>
              ))}
            </dl>
            {relatorio.linhas.length === 0 ? (
              <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
                Sem registos neste período. Experimente alargar as datas.
              </p>
            ) : (
              <div className="overflow-x-auto rounded-lg border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      {relatorio.colunas.map((c) => (
                        <TableHead key={c.chave} className={c.tipo ? "text-right" : undefined}>
                          {c.titulo}
                        </TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {relatorio.linhas.slice(0, 50).map((l, i) => (
                      <TableRow key={i}>
                        {relatorio.colunas.map((c) => {
                          const v = l[c.chave];
                          return (
                            <TableCell key={c.chave} className={c.tipo ? "text-right tabular-nums" : undefined}>
                              {typeof v === "number" && c.tipo === "moeda" ? formatKz(v) : v}
                            </TableCell>
                          );
                        })}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
            {relatorio.linhas.length > 50 ? (
              <p className="text-sm text-muted-foreground">
                A mostrar 50 de {relatorio.linhas.length} linhas. Exporte para ver tudo.
              </p>
            ) : null}
          </CardContent>
        </Card>
      ) : null}
    </>
  );
}
