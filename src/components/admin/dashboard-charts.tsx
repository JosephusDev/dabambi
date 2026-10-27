"use client";

/**
 * Gráficos do painel (RF11) com o componente Chart do shadcn (Recharts 3).
 *
 * Regras seguidas: um eixo por gráfico (marcações e receita em gráficos separados),
 * cores fixas e validadas (--chart-1 dourado, --chart-2 azul), traço de 2 px, barras com
 * cantos de 4 px e 2 px de intervalo, grelha discreta, tooltip ao passar e, por baixo de
 * cada gráfico, a tabela com os mesmos dados (acessibilidade e leitura sem cor).
 */
import { Area, AreaChart, Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import {
  type ChartConfig,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { formatKz } from "@/lib/format";

const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const rotuloMes = (m: string) => {
  const [ano, mes] = m.split("-");
  return `${MESES[Number(mes) - 1]} ${ano?.slice(2)}`;
};
const compactoKz = (v: number) =>
  v >= 1_000_000
    ? `${(v / 1_000_000).toLocaleString("pt-AO", { maximumFractionDigits: 1 })} M`
    : v >= 1000
      ? `${Math.round(v / 1000)} mil`
      : String(v);

function TabelaDados({
  titulo,
  cabecalhos,
  linhas,
}: {
  titulo: string;
  cabecalhos: string[];
  linhas: (string | number)[][];
}) {
  return (
    <details className="mt-3 text-sm">
      <summary className="cursor-pointer text-muted-foreground select-none hover:text-foreground">
        Ver dados em tabela
      </summary>
      <table className="mt-2 w-full text-left">
        <caption className="sr-only">{titulo}</caption>
        <thead>
          <tr className="border-b">
            {cabecalhos.map((c, i) => (
              <th key={c} scope="col" className={`py-1 font-medium ${i > 0 ? "text-right" : ""}`}>
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {linhas.map((l) => (
            <tr key={String(l[0])} className="border-b last:border-b-0">
              {l.map((v, i) => (
                <td key={i} className={`py-1 tabular-nums ${i > 0 ? "text-right" : ""}`}>
                  {v}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}

const cfgMarcacoes = { marcacoes: { label: "Marcações", color: "var(--chart-2)" } } satisfies ChartConfig;

export function MarcacoesMensais({ dados }: { dados: { mes: string; marcacoes: number }[] }) {
  const pontos = dados.map((d) => ({ ...d, rotulo: rotuloMes(d.mes) }));
  return (
    <>
      <ChartContainer config={cfgMarcacoes} className="aspect-auto h-56 w-full">
        <AreaChart data={pontos} margin={{ left: 0, right: 8, top: 8 }}>
          <CartesianGrid vertical={false} strokeOpacity={0.4} />
          <XAxis dataKey="rotulo" tickLine={false} axisLine={false} tickMargin={8} minTickGap={16} />
          <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={28} />
          <ChartTooltip cursor content={<ChartTooltipContent indicator="line" />} />
          <Area
            dataKey="marcacoes"
            type="monotone"
            stroke="var(--color-marcacoes)"
            strokeWidth={2}
            fill="var(--color-marcacoes)"
            fillOpacity={0.12}
            dot={{ r: 4, strokeWidth: 2, fill: "var(--background)" }}
            activeDot={{ r: 5 }}
          />
        </AreaChart>
      </ChartContainer>
      <TabelaDados
        titulo="Marcações por mês"
        cabecalhos={["Mês", "Marcações"]}
        linhas={pontos.map((p) => [p.rotulo, p.marcacoes])}
      />
    </>
  );
}

const cfgReceita = { receita: { label: "Receita aceite", color: "var(--chart-1)" } } satisfies ChartConfig;

export function ReceitaMensal({ dados }: { dados: { mes: string; receita: number }[] }) {
  const pontos = dados.map((d) => ({ ...d, rotulo: rotuloMes(d.mes) }));
  return (
    <>
      <ChartContainer config={cfgReceita} className="aspect-auto h-56 w-full">
        <BarChart data={pontos} margin={{ left: 0, right: 8, top: 16 }} barCategoryGap={2}>
          <CartesianGrid vertical={false} strokeOpacity={0.4} />
          <XAxis dataKey="rotulo" tickLine={false} axisLine={false} tickMargin={8} minTickGap={16} />
          <YAxis tickLine={false} axisLine={false} width={64} tickFormatter={compactoKz} />
          <ChartTooltip
            cursor={{ fillOpacity: 0.3 }}
            content={<ChartTooltipContent formatter={(v) => formatKz(Number(v))} hideIndicator={false} />}
          />
          <Bar dataKey="receita" fill="var(--color-receita)" radius={[4, 4, 0, 0]} maxBarSize={28} />
        </BarChart>
      </ChartContainer>
      <TabelaDados
        titulo="Receita aceite por mês"
        cabecalhos={["Mês", "Receita"]}
        linhas={pontos.map((p) => [p.rotulo, formatKz(p.receita)])}
      />
    </>
  );
}

const cfgServico = { total: { label: "Marcações", color: "var(--chart-2)" } } satisfies ChartConfig;

export function PorServico({ dados }: { dados: { servico: string; total: number }[] }) {
  return (
    <>
      <ChartContainer
        config={cfgServico}
        className="aspect-auto w-full"
        style={{ height: Math.max(160, dados.length * 40) }}
      >
        <BarChart data={dados} layout="vertical" margin={{ left: 0, right: 24 }} barCategoryGap={6}>
          <CartesianGrid horizontal={false} strokeOpacity={0.4} />
          <XAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} />
          <YAxis
            type="category"
            dataKey="servico"
            tickLine={false}
            axisLine={false}
            width={150}
            tick={{ fontSize: 12 }}
          />
          <ChartTooltip cursor={{ fillOpacity: 0.3 }} content={<ChartTooltipContent />} />
          <Bar dataKey="total" fill="var(--color-total)" radius={[0, 4, 4, 0]} maxBarSize={22} />
        </BarChart>
      </ChartContainer>
      <TabelaDados
        titulo="Marcações por serviço"
        cabecalhos={["Serviço", "Marcações"]}
        linhas={dados.map((d) => [d.servico, d.total])}
      />
    </>
  );
}

const cfgConsultor = {
  concluidas: { label: "Concluídas", color: "var(--chart-1)" },
  outras: { label: "Por realizar", color: "var(--chart-2)" },
} satisfies ChartConfig;

export function PorConsultor({ dados }: { dados: { consultor: string; total: number; concluidas: number }[] }) {
  const pontos = dados.map((d) => ({
    consultor: d.consultor,
    concluidas: d.concluidas,
    outras: d.total - d.concluidas,
  }));
  return (
    <>
      <ChartContainer
        config={cfgConsultor}
        className="aspect-auto w-full"
        style={{ height: Math.max(180, dados.length * 48 + 40) }}
      >
        <BarChart data={pontos} layout="vertical" margin={{ left: 0, right: 24 }} barCategoryGap={8}>
          <CartesianGrid horizontal={false} strokeOpacity={0.4} />
          <XAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} />
          <YAxis
            type="category"
            dataKey="consultor"
            tickLine={false}
            axisLine={false}
            width={150}
            tick={{ fontSize: 12 }}
          />
          <ChartTooltip cursor={{ fillOpacity: 0.3 }} content={<ChartTooltipContent />} />
          <ChartLegend content={<ChartLegendContent />} />
          {/* stroke da cor do fundo = 2 px de separação entre os segmentos empilhados */}
          <Bar
            dataKey="concluidas"
            stackId="a"
            fill="var(--color-concluidas)"
            stroke="var(--card)"
            strokeWidth={2}
            maxBarSize={24}
          />
          <Bar
            dataKey="outras"
            stackId="a"
            fill="var(--color-outras)"
            stroke="var(--card)"
            strokeWidth={2}
            radius={[0, 4, 4, 0]}
            maxBarSize={24}
          />
        </BarChart>
      </ChartContainer>
      <TabelaDados
        titulo="Marcações por consultor"
        cabecalhos={["Consultor", "Concluídas", "Por realizar"]}
        linhas={pontos.map((p) => [p.consultor, p.concluidas, p.outras])}
      />
    </>
  );
}
