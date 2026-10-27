/**
 * Etiquetas em português (Angola) para os valores dos enums da BD.
 */
import type {
  EstadoContacto,
  EstadoMarcacao,
  EstadoPedido,
  EstadoProposta,
  Modalidade,
  TipoCliente,
} from "@/server/db/schema/enums";

export const ESTADO_MARCACAO_LABEL: Record<EstadoMarcacao, string> = {
  pendente: "Pendente",
  confirmada: "Confirmada",
  reagendada: "Reagendada",
  cancelada: "Cancelada",
  concluida: "Concluída",
};

export const ESTADO_PEDIDO_LABEL: Record<EstadoPedido, string> = {
  recebido: "Recebido",
  em_analise: "Em análise",
  proposta_enviada: "Proposta enviada",
  em_execucao: "Em execução",
  concluido: "Concluído",
};

export const ESTADO_PROPOSTA_LABEL: Record<EstadoProposta, string> = {
  rascunho: "Rascunho",
  enviada: "Enviada",
  aceite: "Aceite",
  recusada: "Recusada",
};

export const ESTADO_CONTACTO_LABEL: Record<EstadoContacto, string> = {
  novo: "Novo",
  em_tratamento: "Em tratamento",
  respondido: "Respondido",
  arquivado: "Arquivado",
};

export const MODALIDADE_LABEL: Record<Modalidade, string> = {
  presencial: "Presencial",
  videoconferencia: "Videoconferência",
};

export const TIPO_CLIENTE_LABEL: Record<TipoCliente, string> = {
  empresa: "Empresa",
  particular: "Particular",
};

/**
 * Cor sólida por estado da marcação (agenda e legenda), da mesma família dos Badges.
 * No FullCalendar 7 o tema deriva desta cor o fundo claro e a barra lateral do evento.
 */
export const COR_ESTADO_MARCACAO: Record<EstadoMarcacao, string> = {
  pendente: "#E0981A",
  confirmada: "#16A34A",
  reagendada: "#0737B2",
  cancelada: "#DC2626",
  concluida: "#737373",
};
