/**
 * Relatórios por intervalo de datas (RF12): atendimentos, clientes e propostas.
 *
 * O intervalo é limitado a 12 meses e a 5000 linhas: assim cada exportação termina
 * bem dentro do tempo máximo de uma função serverless (e o ficheiro continua leve).
 * Os dias são interpretados no fuso de Luanda.
 */
import { and, asc, count, desc, eq, gte, lt, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { formatDate, formatDateTime } from "@/lib/format";
import { ESTADO_MARCACAO_LABEL, ESTADO_PROPOSTA_LABEL, MODALIDADE_LABEL, TIPO_CLIENTE_LABEL } from "@/lib/labels";
import { addDays, luandaToDate } from "@/lib/time";
import type { DbOrTx } from "@/server/db/client";
import { appointments, clients, consultants, proposals, services, user } from "@/server/db/schema";
import { BusinessError } from "./errors";

export const TIPOS_RELATORIO = ["atendimentos", "clientes", "propostas"] as const;
export type TipoRelatorio = (typeof TIPOS_RELATORIO)[number];
export const MAX_LINHAS = 5000;

export type Coluna = { chave: string; titulo: string; largura: number; tipo?: "texto" | "moeda" | "numero" };
export type Relatorio = {
  titulo: string;
  periodo: string;
  colunas: Coluna[];
  linhas: Record<string, string | number>[];
  resumo: { rotulo: string; valor: string }[];
};

const clienteUser = alias(user, "cliente_user");
const consultorUser = alias(user, "consultor_user");

/** Intervalo [de, ate] em dias de Luanda → instantes [início do 1.º dia, início do dia seguinte ao último). */
function intervalo(de: string, ate: string) {
  if (ate < de) throw new BusinessError("A data final tem de ser igual ou posterior à inicial.");
  if (addDays(de, 366) < ate) throw new BusinessError("O intervalo máximo é de 12 meses.");
  return { inicio: luandaToDate(de, "00:00"), fim: luandaToDate(addDays(ate, 1), "00:00") };
}

export async function buildReport(database: DbOrTx, tipo: TipoRelatorio, de: string, ate: string): Promise<Relatorio> {
  const { inicio, fim } = intervalo(de, ate);
  const periodo = `${formatDate(`${de}T12:00:00Z`)} a ${formatDate(`${ate}T12:00:00Z`)}`;

  if (tipo === "atendimentos") {
    const linhas = await database
      .select({
        inicio: appointments.inicio,
        estado: appointments.estado,
        modalidade: appointments.modalidade,
        servico: services.nome,
        cliente: clienteUser.name,
        empresa: clients.nomeEmpresa,
        consultor: consultorUser.name,
      })
      .from(appointments)
      .innerJoin(services, eq(services.id, appointments.serviceId))
      .innerJoin(clients, eq(clients.id, appointments.clientId))
      .innerJoin(clienteUser, eq(clienteUser.id, clients.userId))
      .innerJoin(consultants, eq(consultants.id, appointments.consultantId))
      .innerJoin(consultorUser, eq(consultorUser.id, consultants.userId))
      .where(and(gte(appointments.inicio, inicio), lt(appointments.inicio, fim)))
      .orderBy(asc(appointments.inicio))
      .limit(MAX_LINHAS);

    const porEstado = await database
      .select({ estado: appointments.estado, total: count() })
      .from(appointments)
      .where(and(gte(appointments.inicio, inicio), lt(appointments.inicio, fim)))
      .groupBy(appointments.estado);

    return {
      titulo: "Relatório de atendimentos",
      periodo,
      colunas: [
        { chave: "data", titulo: "Data e hora", largura: 18 },
        { chave: "cliente", titulo: "Cliente", largura: 30 },
        { chave: "servico", titulo: "Serviço", largura: 32 },
        { chave: "consultor", titulo: "Consultor", largura: 24 },
        { chave: "modalidade", titulo: "Modalidade", largura: 16 },
        { chave: "estado", titulo: "Estado", largura: 13 },
      ],
      linhas: linhas.map((l) => ({
        data: formatDateTime(l.inicio),
        cliente: l.empresa ?? l.cliente,
        servico: l.servico,
        consultor: l.consultor,
        modalidade: MODALIDADE_LABEL[l.modalidade],
        estado: ESTADO_MARCACAO_LABEL[l.estado],
      })),
      resumo: [
        { rotulo: "Total de marcações", valor: String(porEstado.reduce((n, e) => n + e.total, 0)) },
        ...porEstado.map((e) => ({ rotulo: ESTADO_MARCACAO_LABEL[e.estado], valor: String(e.total) })),
      ],
    };
  }

  if (tipo === "clientes") {
    const marcacoes = sql<number>`(select count(*) from ${appointments} where ${appointments.clientId} = ${clients.id}
      and ${appointments.inicio} >= ${inicio.toISOString()}::timestamptz and ${appointments.inicio} < ${fim.toISOString()}::timestamptz)`.mapWith(
      Number,
    );
    const aceites = sql<string>`(select coalesce(sum(${proposals.total}), 0)::text from ${proposals}
      where ${proposals.clientId} = ${clients.id} and ${proposals.estado} = 'aceite'
      and ${proposals.respondidaEm} >= ${inicio.toISOString()}::timestamptz and ${proposals.respondidaEm} < ${fim.toISOString()}::timestamptz)`;
    const linhas = await database
      .select({
        nome: user.name,
        empresa: clients.nomeEmpresa,
        tipo: clients.tipo,
        nif: clients.nif,
        telefone: user.phone,
        registo: clients.criadoEm,
        marcacoes,
        aceites,
      })
      .from(clients)
      .innerJoin(user, eq(user.id, clients.userId))
      .orderBy(desc(marcacoes), asc(user.name))
      .limit(MAX_LINHAS);
    const novos = linhas.filter((l) => l.registo >= inicio && l.registo < fim).length;
    const activos = linhas.filter((l) => l.marcacoes > 0).length;
    return {
      titulo: "Relatório de clientes",
      periodo,
      colunas: [
        { chave: "cliente", titulo: "Cliente", largura: 32 },
        { chave: "tipo", titulo: "Tipo", largura: 12 },
        { chave: "nif", titulo: "NIF", largura: 16 },
        { chave: "telefone", titulo: "Telefone", largura: 16 },
        { chave: "registo", titulo: "Registo", largura: 12 },
        { chave: "marcacoes", titulo: "Marcações no período", largura: 12, tipo: "numero" },
        { chave: "aceites", titulo: "Propostas aceites (Kz)", largura: 18, tipo: "moeda" },
      ],
      linhas: linhas.map((l) => ({
        cliente: l.empresa ?? l.nome,
        tipo: TIPO_CLIENTE_LABEL[l.tipo],
        nif: l.nif ?? "—",
        telefone: l.telefone ?? "—",
        registo: formatDate(l.registo),
        marcacoes: l.marcacoes,
        aceites: Number(l.aceites),
      })),
      resumo: [
        { rotulo: "Total de clientes", valor: String(linhas.length) },
        { rotulo: "Novos no período", valor: String(novos) },
        { rotulo: "Com marcações no período", valor: String(activos) },
      ],
    };
  }

  const linhas = await database
    .select({
      numero: proposals.numero,
      criadoEm: proposals.criadoEm,
      estado: proposals.estado,
      total: proposals.total,
      validade: proposals.validade,
      cliente: clienteUser.name,
      empresa: clients.nomeEmpresa,
      consultor: consultorUser.name,
    })
    .from(proposals)
    .innerJoin(clients, eq(clients.id, proposals.clientId))
    .innerJoin(clienteUser, eq(clienteUser.id, clients.userId))
    .innerJoin(consultants, eq(consultants.id, proposals.consultantId))
    .innerJoin(consultorUser, eq(consultorUser.id, consultants.userId))
    .where(and(gte(proposals.criadoEm, inicio), lt(proposals.criadoEm, fim)))
    .orderBy(asc(proposals.numero))
    .limit(MAX_LINHAS);
  const soma = (estado?: string) =>
    linhas.filter((l) => !estado || l.estado === estado).reduce((n, l) => n + Number(l.total), 0);
  const fmt = (v: number) => new Intl.NumberFormat("pt-AO", { style: "currency", currency: "AOA" }).format(v);
  const aceites = linhas.filter((l) => l.estado === "aceite").length;
  const respondidas = linhas.filter((l) => l.estado === "aceite" || l.estado === "recusada").length;
  return {
    titulo: "Relatório de propostas",
    periodo,
    colunas: [
      { chave: "numero", titulo: "Número", largura: 16 },
      { chave: "data", titulo: "Data", largura: 12 },
      { chave: "cliente", titulo: "Cliente", largura: 30 },
      { chave: "consultor", titulo: "Consultor", largura: 24 },
      { chave: "estado", titulo: "Estado", largura: 12 },
      { chave: "total", titulo: "Total (Kz)", largura: 18, tipo: "moeda" },
    ],
    linhas: linhas.map((l) => ({
      numero: l.numero,
      data: formatDate(l.criadoEm),
      cliente: l.empresa ?? l.cliente,
      consultor: l.consultor,
      estado: ESTADO_PROPOSTA_LABEL[l.estado],
      total: Number(l.total),
    })),
    resumo: [
      { rotulo: "Propostas no período", valor: String(linhas.length) },
      { rotulo: "Valor total", valor: fmt(soma()) },
      { rotulo: "Valor aceite", valor: fmt(soma("aceite")) },
      { rotulo: "Taxa de aceitação", valor: respondidas ? `${Math.round((aceites / respondidas) * 100)} %` : "—" },
    ],
  };
}
