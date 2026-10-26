"use client";

/**
 * Sidebar colapsável das áreas autenticadas (componente Sidebar do shadcn).
 * Em telemóvel abre como Sheet; em desktop colapsa para ícones (estado guardado num cookie).
 */
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/layout/logo";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar";
import { ROLE_HOME, type Role } from "@/lib/roles";
import { NAV_BY_ROLE } from "./nav-config";
import { UserMenu } from "./user-menu";

type Props = { role: Role; user: { name: string; email: string } };

export function AppSidebar({ role, user }: Props) {
  const pathname = usePathname();
  const { isMobile, setOpenMobile } = useSidebar();
  const home = ROLE_HOME[role];

  // O item do painel só fica activo na rota exacta; os outros também nas sub-rotas.
  const isActive = (href: string) =>
    href === home ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="h-16 justify-center">
        {/* Sidebar expandida: logótipo completo (versão clara); colapsada: só o símbolo. */}
        <Logo href={home} tone="light" height={36} className="px-1 group-data-[collapsible=icon]:hidden" />
        <Link href={home} className="hidden justify-center group-data-[collapsible=icon]:flex">
          <Image src="/logo.svg" alt="Dabambi — início" width={28} height={28} />
        </Link>
      </SidebarHeader>
      <SidebarContent>
        {NAV_BY_ROLE[role].map((group) => (
          <SidebarGroup key={group.label}>
            <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((item) => (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton asChild isActive={isActive(item.href)} tooltip={item.label}>
                      <Link
                        href={item.href}
                        aria-current={isActive(item.href) ? "page" : undefined}
                        onClick={() => isMobile && setOpenMobile(false)}
                      >
                        <item.icon aria-hidden />
                        <span>{item.label}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
      <SidebarFooter>
        <UserMenu role={role} user={user} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
