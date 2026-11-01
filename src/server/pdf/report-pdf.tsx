/**
 * PDF genérico de relatório (tabela em A4 horizontal, com o logótipo e um resumo).
 */
import "server-only";
import { Document, Image, Page, renderToBuffer, StyleSheet, Text, View } from "@react-pdf/renderer";
import { formatDateTime } from "@/lib/format";
import { site } from "@/lib/site";
import { CONTEUDO_PADRAO, type ConteudoSite } from "@/lib/validations/site-content";
import type { Relatorio } from "@/server/services/reports";
import { LOGO_ALTURA, LOGO_LARGURA, LOGO_PNG_BASE64 } from "./logo-data";

/** Logótipo embutido no código (na Vercel a pasta public/ não está no disco da função). */
const LOGO = Buffer.from(LOGO_PNG_BASE64, "base64");

const AZUL_ESCURO = "#0A2A7A";
const CINZA = "#525252";

const kz = (v: number) =>
  new Intl.NumberFormat("pt-AO", { style: "currency", currency: "AOA" }).format(v).replace(/[  ]/g, " ");
const limpo = (s: string) => s.replace(/[  ]/g, " ");

const s = StyleSheet.create({
  page: { padding: 32, fontSize: 8.5, fontFamily: "Helvetica", color: "#171717" },
  topo: { flexDirection: "row", alignItems: "center", gap: 14, marginBottom: 12 },
  logo: { width: 110, height: (110 * LOGO_ALTURA) / LOGO_LARGURA },
  empresa: { marginLeft: "auto", textAlign: "right", fontSize: 7.5, color: CINZA, lineHeight: 1.4 },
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

/** `empresa`: contactos editáveis do site (por omissão, os de origem). */
export async function renderReportPdf(
  r: Relatorio,
  empresa: ConteudoSite["contactos"] = CONTEUDO_PADRAO.contactos,
): Promise<Buffer> {
  const totalLargura = r.colunas.reduce((n, c) => n + c.largura, 0);
  const valor = (v: string | number | undefined, tipo?: string) =>
    typeof v === "number" ? (tipo === "moeda" ? kz(v) : String(v)) : limpo(v ?? "");

  const doc = (
    <Document title={`${r.titulo} — ${r.periodo}`} author={site.name} language="pt-AO">
      <Page size="A4" orientation="landscape" style={s.page}>
        {/* Logótipo no canto superior esquerdo, título ao lado e dados da empresa à direita. */}
        <View style={s.topo}>
          {/* eslint-disable-next-line jsx-a11y/alt-text -- o Image do react-pdf não tem "alt". */}
          <Image style={s.logo} src={{ data: LOGO, format: "png" }} />
          <View>
            <Text style={s.titulo}>{r.titulo}</Text>
            <Text style={s.periodo}>Período: {r.periodo}</Text>
          </View>
          <View style={s.empresa}>
            <Text>{site.name}</Text>
            {empresa.nif ? <Text>NIF {empresa.nif}</Text> : null}
            <Text>{empresa.email}</Text>
          </View>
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
