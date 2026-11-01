/**
 * PDF da proposta (RF09) com @react-pdf/renderer, gerado no servidor.
 * Usa a fonte Helvetica embutida no PDF (sem descarregar fontes: rápido e sem dependências).
 */
import "server-only";
import { Document, Image, Page, renderToBuffer, StyleSheet, Text, View } from "@react-pdf/renderer";
import { formatDate, formatDateTime, formatKz } from "@/lib/format";
import { ESTADO_PROPOSTA_LABEL } from "@/lib/labels";
import { fromCents, lineTotalCents } from "@/lib/money";
import { site } from "@/lib/site";
import { CONTEUDO_PADRAO, type ConteudoSite } from "@/lib/validations/site-content";
import type { PropostaDetalhe } from "@/server/services/proposals";
import { LOGO_ALTURA, LOGO_LARGURA, LOGO_PNG_BASE64 } from "./logo-data";

const AZUL = "#0737B2";
const AZUL_ESCURO = "#0A2A7A";
const DOURADO = "#E0981A";
const CINZA = "#525252";

/** A Helvetica do PDF não tem o espaço fino usado pelo Intl ("150 000,00 Kz"): troca-se por espaço normal. */
const kz = (v: string | number) => formatKz(v).replace(/[  ]/g, " ");
const pct = (v: string) => `${Number(v).toLocaleString("pt-AO", { maximumFractionDigits: 2 })} %`;

const s = StyleSheet.create({
  page: { padding: 40, fontSize: 10, fontFamily: "Helvetica", color: "#171717" },
  topo: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  logo: { width: 150, height: (150 * LOGO_ALTURA) / LOGO_LARGURA },
  empresa: { textAlign: "right", fontSize: 8.5, color: CINZA, lineHeight: 1.4 },
  faixa: {
    marginTop: 18,
    paddingVertical: 10,
    paddingHorizontal: 14,
    backgroundColor: AZUL_ESCURO,
    color: "#fff",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  titulo: { fontSize: 15, fontFamily: "Helvetica-Bold" },
  numero: { fontSize: 11, fontFamily: "Helvetica-Bold", color: DOURADO },
  blocos: { flexDirection: "row", marginTop: 16, gap: 16 },
  bloco: { flex: 1, padding: 10, borderWidth: 1, borderColor: "#e5e5e5", borderRadius: 4 },
  rotulo: { fontSize: 7.5, color: CINZA, textTransform: "uppercase", marginBottom: 3, letterSpacing: 0.5 },
  forte: { fontFamily: "Helvetica-Bold" },
  tabela: { marginTop: 18, borderWidth: 1, borderColor: "#e5e5e5", borderRadius: 4 },
  linhaCab: {
    flexDirection: "row",
    backgroundColor: "#f5f5f5",
    paddingVertical: 6,
    paddingHorizontal: 8,
    fontFamily: "Helvetica-Bold",
    fontSize: 8.5,
  },
  linha: {
    flexDirection: "row",
    paddingVertical: 7,
    paddingHorizontal: 8,
    borderTopWidth: 1,
    borderTopColor: "#eeeeee",
  },
  cDesc: { flex: 4 },
  cQtd: { flex: 1, textAlign: "right" },
  cPreco: { flex: 2, textAlign: "right" },
  cDescPct: { flex: 1.2, textAlign: "right" },
  cTotal: { flex: 2, textAlign: "right" },
  totalBox: {
    marginTop: 10,
    alignSelf: "flex-end",
    width: 220,
    padding: 10,
    backgroundColor: "#EAF0FF",
    borderRadius: 4,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  totalValor: { fontSize: 13, fontFamily: "Helvetica-Bold", color: AZUL },
  obs: { marginTop: 18, padding: 10, borderLeftWidth: 3, borderLeftColor: DOURADO, backgroundColor: "#FBEFD9" },
  rodape: {
    position: "absolute",
    bottom: 24,
    left: 40,
    right: 40,
    fontSize: 7.5,
    color: CINZA,
    textAlign: "center",
    borderTopWidth: 1,
    borderTopColor: "#e5e5e5",
    paddingTop: 6,
  },
});

/** Logótipo embutido no código (na Vercel a pasta public/ não está no disco da função). */
const LOGO = Buffer.from(LOGO_PNG_BASE64, "base64");

function PropostaDocumento({
  p,
  logo,
  empresa,
}: {
  p: PropostaDetalhe;
  logo: Buffer | null;
  empresa: ConteudoSite["contactos"];
}) {
  return (
    <Document
      title={`Proposta ${p.numero}`}
      author={site.name}
      subject={`Proposta para ${p.empresa ?? p.cliente}`}
      language="pt-AO"
    >
      <Page size="A4" style={s.page}>
        <View style={s.topo}>
          {logo ? (
            // eslint-disable-next-line jsx-a11y/alt-text -- o Image do react-pdf não tem "alt"; o PDF tem título e o nome da empresa em texto.
            <Image style={s.logo} src={{ data: logo, format: "png" }} />
          ) : (
            <Text style={s.titulo}>{site.name}</Text>
          )}
          <View style={s.empresa}>
            <Text style={s.forte}>{site.name}</Text>
            {empresa.nif ? <Text>NIF {empresa.nif}</Text> : null}
            <Text>{empresa.morada}</Text>
            <Text>{empresa.telefones.join(" · ")}</Text>
            <Text>{empresa.email}</Text>
          </View>
        </View>

        <View style={s.faixa}>
          <Text style={s.titulo}>Proposta comercial</Text>
          <Text style={s.numero}>{p.numero}</Text>
        </View>

        <View style={s.blocos}>
          <View style={s.bloco}>
            <Text style={s.rotulo}>Cliente</Text>
            <Text style={s.forte}>{p.empresa ?? p.cliente}</Text>
            {p.empresa ? <Text>A/c {p.cliente}</Text> : null}
            {p.nif ? <Text>NIF {p.nif}</Text> : null}
            {p.endereco || p.provincia ? <Text>{[p.endereco, p.provincia].filter(Boolean).join(", ")}</Text> : null}
            <Text>{[p.clienteEmail, p.clienteTelefone].filter(Boolean).join(" · ")}</Text>
          </View>
          <View style={s.bloco}>
            <Text style={s.rotulo}>Proposta</Text>
            <Text>Data: {formatDate(p.enviadaEm ?? p.criadoEm)}</Text>
            <Text>Válida até: {formatDate(`${p.validade}T12:00:00Z`)}</Text>
            <Text>Estado: {ESTADO_PROPOSTA_LABEL[p.estado]}</Text>
            <Text>Consultor: {p.consultor}</Text>
            {p.pedido ? <Text>Pedido: {p.pedido}</Text> : null}
          </View>
        </View>

        <View style={s.tabela}>
          <View style={s.linhaCab}>
            <Text style={s.cDesc}>Serviço</Text>
            <Text style={s.cQtd}>Qtd.</Text>
            <Text style={s.cPreco}>Preço unit.</Text>
            <Text style={s.cDescPct}>Desc.</Text>
            <Text style={s.cTotal}>Total</Text>
          </View>
          {p.itens.map((i) => (
            <View key={i.id} style={s.linha} wrap={false}>
              <Text style={s.cDesc}>{i.descricao}</Text>
              <Text style={s.cQtd}>{i.quantidade}</Text>
              <Text style={s.cPreco}>{kz(i.precoUnitario)}</Text>
              <Text style={s.cDescPct}>{Number(i.desconto) > 0 ? pct(i.desconto) : "—"}</Text>
              <Text style={s.cTotal}>{kz(fromCents(lineTotalCents(i.quantidade, i.precoUnitario, i.desconto)))}</Text>
            </View>
          ))}
        </View>

        <View style={s.totalBox}>
          <Text style={s.forte}>Total</Text>
          <Text style={s.totalValor}>{kz(p.total)}</Text>
        </View>

        {p.observacoes ? (
          <View style={s.obs}>
            <Text style={s.rotulo}>Observações</Text>
            <Text>{p.observacoes}</Text>
          </View>
        ) : null}

        <Text style={s.rodape} fixed>
          {site.name} · Documento gerado em {formatDateTime(new Date())} (hora de Luanda). Valores em Kwanza (AOA). Esta
          proposta não constitui factura.
        </Text>
      </Page>
    </Document>
  );
}

/** `empresa`: contactos editáveis do site (por omissão, os de origem). */
export async function renderProposalPdf(
  p: PropostaDetalhe,
  empresa: ConteudoSite["contactos"] = CONTEUDO_PADRAO.contactos,
): Promise<Buffer> {
  return renderToBuffer(<PropostaDocumento p={p} logo={LOGO} empresa={empresa} />);
}
