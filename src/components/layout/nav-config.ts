/**
 * Menus da sidebar por perfil.
 */
import {
  BarChart3,
  CalendarClock,
  CalendarDays,
  CalendarPlus,
  FileSignature,
  Globe,
  Inbox,
  LayoutDashboard,
  ListChecks,
  MessageSquare,
  Palette,
  Star,
  Tags,
  UserCog,
  UserRound,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { Role } from "@/lib/roles";

export type NavItem = { href: string; label: string; icon: LucideIcon };
export type NavGroup = { label: string; items: NavItem[] };

export const NAV_BY_ROLE: Record<Role, NavGroup[]> = {
  cliente: [
    {
      label: "Área do cliente",
      items: [
        { href: "/cliente", label: "Painel", icon: LayoutDashboard },
        { href: "/cliente/marcar", label: "Marcar reunião", icon: CalendarPlus },
        { href: "/cliente/marcacoes", label: "As minhas marcações", icon: CalendarDays },
        { href: "/cliente/pedidos", label: "Pedidos", icon: ListChecks },
        { href: "/cliente/propostas", label: "Propostas", icon: FileSignature },
        { href: "/cliente/mensagens", label: "Mensagens", icon: MessageSquare },
        { href: "/cliente/perfil", label: "Perfil", icon: UserRound },
      ],
    },
  ],
  consultor: [
    {
      label: "Consultor",
      items: [
        { href: "/consultor", label: "Agenda", icon: CalendarDays },
        { href: "/consultor/disponibilidade", label: "Disponibilidade", icon: CalendarClock },
        { href: "/consultor/clientes", label: "Clientes", icon: Users },
        { href: "/consultor/pedidos", label: "Pedidos", icon: ListChecks },
        { href: "/consultor/propostas", label: "Propostas", icon: FileSignature },
        { href: "/consultor/mensagens", label: "Mensagens", icon: MessageSquare },
      ],
    },
  ],
  admin: [
    {
      label: "Gestão",
      items: [
        { href: "/admin", label: "Painel", icon: LayoutDashboard },
        { href: "/admin/clientes", label: "Clientes", icon: Users },
        { href: "/admin/marcacoes", label: "Marcações", icon: CalendarDays },
        { href: "/admin/pedidos", label: "Pedidos", icon: ListChecks },
        { href: "/admin/propostas", label: "Propostas", icon: FileSignature },
        { href: "/admin/mensagens", label: "Mensagens", icon: MessageSquare },
        { href: "/admin/contactos", label: "Pedidos de contacto", icon: Inbox },
        { href: "/admin/feedback", label: "Feedback", icon: Star },
      ],
    },
    {
      label: "Configuração",
      items: [
        { href: "/admin/utilizadores", label: "Utilizadores", icon: UserCog },
        { href: "/admin/site", label: "Gestão do site", icon: Globe },
        { href: "/admin/servicos", label: "Serviços", icon: Tags },
        { href: "/admin/relatorios", label: "Relatórios", icon: BarChart3 },
        { href: "/admin/design", label: "Design system", icon: Palette },
      ],
    },
  ],
};
