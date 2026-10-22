/**
 * Badges de estado com cores consistentes em toda a aplicação.
 * Cada cor tem também o texto do estado (não se depende só da cor — WCAG 1.4.1).
 */
import { Badge } from "@/components/ui/badge";
import { ESTADO_MARCACAO_LABEL, ESTADO_PEDIDO_LABEL, ESTADO_PROPOSTA_LABEL } from "@/lib/labels";
import { cn } from "@/lib/utils";
import type { EstadoMarcacao, EstadoPedido, EstadoProposta } from "@/server/db/schema/enums";

const TOM = {
  ambar: "border-transparent bg-accent text-accent-foreground",
  verde: "border-transparent bg-success text-success-foreground",
  azul: "border-transparent bg-info text-info-foreground",
  vermelho: "border-transparent bg-destructive/10 text-destructive dark:bg-destructive/20",
  cinzento: "border-transparent bg-muted text-foreground/80",
} as const;

const MARCACAO: Record<EstadoMarcacao, keyof typeof TOM> = {
  pendente: "ambar",
  confirmada: "verde",
  reagendada: "azul",
  cancelada: "vermelho",
  concluida: "cinzento",
};

const PEDIDO: Record<EstadoPedido, keyof typeof TOM> = {
  recebido: "cinzento",
  em_analise: "ambar",
  proposta_enviada: "azul",
  em_execucao: "verde",
  concluido: "cinzento",
};

const PROPOSTA: Record<EstadoProposta, keyof typeof TOM> = {
  rascunho: "cinzento",
  enviada: "azul",
  aceite: "verde",
  recusada: "vermelho",
};

export function AppointmentStatusBadge({ estado, className }: { estado: EstadoMarcacao; className?: string }) {
  return <Badge className={cn(TOM[MARCACAO[estado]], className)}>{ESTADO_MARCACAO_LABEL[estado]}</Badge>;
}

export function RequestStatusBadge({ estado, className }: { estado: EstadoPedido; className?: string }) {
  return <Badge className={cn(TOM[PEDIDO[estado]], className)}>{ESTADO_PEDIDO_LABEL[estado]}</Badge>;
}

export function ProposalStatusBadge({ estado, className }: { estado: EstadoProposta; className?: string }) {
  return <Badge className={cn(TOM[PROPOSTA[estado]], className)}>{ESTADO_PROPOSTA_LABEL[estado]}</Badge>;
}
