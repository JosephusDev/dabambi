/**
 * PDF genérico de relatório (tabela em A4 horizontal, com o logótipo e um resumo).
 */
import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { Document, Image, Page, renderToBuffer, StyleSheet, Text, View } from "@react-pdf/renderer";
import { formatDateTime } from "@/lib/format";
import { site } from "@/lib/site";
import type { Relatorio } from "@/server/services/reports";

const AZUL_ESCURO = "#0A2A7A";
const CINZA = "#525252";

const kz = (v: number) =>
  new Intl.NumberFormat("pt-AO", { style: "currency", currency: "AOA" }).format(v).replace(/[  ]/g, " ");
const limpo = (s: string) => s.replace(/[  ]/g, " ");

const s = StyleSheet.create({
  page: { padding: 32, fontSize: 8.5, fontFamily: "Helvetica", color: "#171717" },
  topo: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  logo: { width: 110, height: 48 },
  titulo: { fontSize: 14, fontFamily: "Helvetica-Bold", color: AZUL_ESCURO },
  periodo: { color: CINZA, marginTop: 2 },
  resumo: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 12 },
  cartao: { paddingVertical: 6, paddingHorizontal: 10, backgroundColor: "#EAF0FF", borderRadius: 4 },
  rotulo: { fontSize: 7, color: CINZA, textTransform: "uppercase" },
  valor: { fontSize: 11, fontFamily: "Helvetica-Bold" },
  cab: {
    flexDirection: "row",
    backgroundColor: AZUL_ESCURO,
    color: "#fff",
    fontFamily: "Helvetica-Bold",
    paddingVertical: 5,
  },
  linha: { flexDirection: "row", paddingVertical: 4, borderBottomWidth: 0.5, borderBottomColor: "#e5e5e5" },
  par: { backgroundColor: "#fafafa" },
  celula: { paddingHorizontal: 4 },
  vazio: { padding: 16, textAlign: "center", color: CINZA },
  rodape: {
    position: "absolute",
    bottom: 16,
    left: 32,
    right: 32,
    fontSize: 7,
    color: CINZA,
    flexDirection: "row",
    justifyContent: "space-between",
  },
});

export async function renderReportPdf(r: Relatorio): Promise<Buffer> {
  const logo = await readFile(path.join(process.cwd(), "public", "brand", "logo-dabambi.png")).catch(() => null);
  const totalLargura = r.colunas.reduce((n, c) => n + c.largura, 0);
  const valor = (v: string | number | undefined, tipo?: string) =>
    typeof v === "number" ? (tipo === "moeda" ? kz(v) : String(v)) : limpo(v ?? "");

  const doc = (
    <Document title={`${r.titulo} — ${r.periodo}`} author={site.name} language="pt-AO">
      <Page size="A4" orientation="landscape" style={s.page}>
        <View style={s.topo}>
          <View>
            <Text style={s.titulo}>{r.titulo}</Text>
            <Text style={s.periodo}>Período: {r.periodo}</Text>
          </View>
          {/* eslint-disable-next-line jsx-a11y/alt-text -- o Image do react-pdf não tem "alt". */}
          {logo ? <Image style={s.logo} src={{ data: logo, format: "png" }} /> : <Text>{site.name}</Text>}
        </View>
        <View style={s.resumo}>
          {r.resumo.map((x) => (
            <View key={x.rotulo} style={s.cartao}>
              <Text style={s.rotulo}>{x.rotulo}</Text>
              <Text style={s.valor}>{limpo(x.valor)}</Text>
            </View>
          ))}
        </View>
        <View style={s.cab} fixed>
          {r.colunas.map((c) => (
            <Text
              key={c.chave}
              style={[
                s.celula,
                { width: `${(c.largura / totalLargura) * 100}%`, textAlign: c.tipo ? "right" : "left" },
              ]}
            >
              {c.titulo}
            </Text>
          ))}
        </View>
        {r.linhas.length === 0 ? <Text style={s.vazio}>Sem registos neste período.</Text> : null}
        {r.linhas.map((l, i) => (
          <View key={i} style={i % 2 ? [s.linha, s.par] : s.linha} wrap={false}>
            {r.colunas.map((c) => (
              <Text
                key={c.chave}
                style={[
                  s.celula,
                  { width: `${(c.largura / totalLargura) * 100}%`, textAlign: c.tipo ? "right" : "left" },
                ]}
              >
                {valor(l[c.chave], c.tipo)}
              </Text>
            ))}
          </View>
        ))}
        <View style={s.rodape} fixed>
          <Text>
            {site.name} · gerado em {formatDateTime(new Date())} (hora de Luanda)
          </Text>
          <Text render={({ pageNumber, totalPages }) => `Página ${pageNumber} de ${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
  return renderToBuffer(doc);
}
