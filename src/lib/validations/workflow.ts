/**
 * Schemas de pedidos, propostas e mensagens (partilhados entre browser e servidor).
 */
import { z } from "zod";
import { DIA_REGEX } from "@/lib/time";

export const ESTADOS_PEDIDO = ["recebido", "em_analise", "proposta_enviada", "em_execucao", "concluido"] as const;

export const novoPedidoSchema = z.object({
  titulo: z.string().trim().min(5, "Descreva o pedido num título curto (mín. 5 caracteres).").max(160),
  descricao: z.string().trim().max(2000).optional(),
  serviceId: z.union([z.uuid(), z.literal("")]).optional(),
});
export type NovoPedidoInput = z.infer<typeof novoPedidoSchema>;

export const pedidoEquipaSchema = novoPedidoSchema.extend({ clientId: z.uuid("Escolha o cliente.") });

export const mudarEstadoPedidoSchema = z.object({
  requestId: z.uuid(),
  estado: z.enum(ESTADOS_PEDIDO),
  nota: z.string().trim().max(1000).optional(),
});

const valorKz = z
  .string()
  .trim()
  .regex(/^\d{1,12}(\.\d{1,2})?$/, "Valor inválido (ex.: 85000 ou 85000.50).");

export const itemPropostaSchema = z.object({
  serviceId: z.uuid("Escolha o serviço."),
  quantidade: z.number("Indique a quantidade.").int("Quantidade inteira.").min(1, "Mínimo 1.").max(999),
  precoUnitario: valorKz,
  desconto: z
    .string()
    .trim()
    .regex(/^\d{1,3}(\.\d{1,2})?$/, "Desconto inválido.")
    .refine((v) => Number(v) <= 100, "O desconto não pode passar de 100%."),
});

export const propostaSchema = z.object({
  clientId: z.uuid("Escolha o cliente."),
  requestId: z.union([z.uuid(), z.literal("")]).optional(),
  validade: z.string().regex(DIA_REGEX, "Data de validade inválida."),
  observacoes: z.string().trim().max(2000).optional(),
  itens: z.array(itemPropostaSchema).min(1, "Adicione pelo menos um serviço.").max(30),
});
export type PropostaFormInput = z.infer<typeof propostaSchema>;

export const respostaPropostaSchema = z.object({ id: z.uuid(), resposta: z.enum(["aceite", "recusada"]) });

export const mensagemSchema = z.object({
  conversationId: z.uuid(),
  conteudo: z.string().trim().min(1, "Escreva uma mensagem.").max(4000, "Máximo de 4000 caracteres."),
});

export const novaConversaSchema = z.object({
  assunto: z.string().trim().min(3, "Indique o assunto.").max(120),
  mensagem: z.string().trim().min(1, "Escreva a mensagem.").max(4000),
  /** Cliente: consultor de destino (vazio = Administração). */
  consultantId: z.union([z.uuid(), z.literal("")]).optional(),
  /** Equipa: cliente de destino. */
  clientId: z.uuid().optional(),
});
