/**
 * Enumerações PostgreSQL (pgEnum).
 * Os valores não têm acentos por serem identificadores; as etiquetas acentuadas
 * para a interface estão em `src/lib/labels.ts`.
 */
import { pgEnum } from "drizzle-orm/pg-core";

export const tipoClienteEnum = pgEnum("tipo_cliente", ["empresa", "particular"]);

export const modalidadeEnum = pgEnum("modalidade", ["presencial", "videoconferencia"]);

export const estadoMarcacaoEnum = pgEnum("estado_marcacao", [
  "pendente",
  "confirmada",
  "reagendada",
  "cancelada",
  "concluida",
]);

export const estadoPedidoEnum = pgEnum("estado_pedido", [
  "recebido",
  "em_analise",
  "proposta_enviada",
  "em_execucao",
  "concluido",
]);

export const estadoPropostaEnum = pgEnum("estado_proposta", ["rascunho", "enviada", "aceite", "recusada"]);

export const estadoContactoEnum = pgEnum("estado_contacto", ["novo", "em_tratamento", "respondido", "arquivado"]);

export const tipoNotificacaoEnum = pgEnum("tipo_notificacao", [
  "marcacao",
  "proposta",
  "mensagem",
  "documento",
  "pedido",
  "sistema",
]);

// Tipos TypeScript derivados dos enums (fonte única de verdade).
export type TipoCliente = (typeof tipoClienteEnum.enumValues)[number];
export type Modalidade = (typeof modalidadeEnum.enumValues)[number];
export type EstadoMarcacao = (typeof estadoMarcacaoEnum.enumValues)[number];
export type EstadoPedido = (typeof estadoPedidoEnum.enumValues)[number];
export type EstadoProposta = (typeof estadoPropostaEnum.enumValues)[number];
export type EstadoContacto = (typeof estadoContactoEnum.enumValues)[number];
export type TipoNotificacao = (typeof tipoNotificacaoEnum.enumValues)[number];
