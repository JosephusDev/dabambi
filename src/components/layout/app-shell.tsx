/**
 * Moldura das áreas autenticadas: sidebar + barra superior + conteúdo.
 */
import { cookies } from "next/headers";
import type { ReactNode } from "react";
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import type { Role } from "@/lib/roles";
import { AppSidebar } from "./app-sidebar";
import { NotificationBell } from "./notification-bell";
import { ThemeToggle } from "./theme-toggle";

type Props = { role: Role; user: { name: string; email: string }; children: ReactNode };

export async function AppShell({ role, user, children }: Props) {
  // Recorda se a sidebar estava colapsada (cookie gravado pelo componente Sidebar).
  const defaultOpen = (await cookies()).get("sidebar_state")?.value !== "false";

  return (
    <SidebarProvider defaultOpen={defaultOpen}>
      <AppSidebar role={role} user={user} />
      {/* min-w-0: sem isto, uma tabela larga alarga a página inteira (rolagem horizontal);
          com ele, as tabelas rolam dentro do seu próprio contentor. */}
      <SidebarInset className="min-w-0">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b bg-background/95 px-4 backdrop-blur">
          <SidebarTrigger aria-label="Mostrar ou esconder o menu" />
          <Separator orientation="vertical" className="h-5" />
          <span className="text-sm text-muted-foreground">Dabambi Consultoria</span>
          <div className="ml-auto flex items-center gap-1">
            <NotificationBell />
            <ThemeToggle />
          </div>
        </header>
        <div id="conteudo" className="mx-auto w-full max-w-6xl min-w-0 flex-1 p-4 sm:p-6">
          {children}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}

/** Título de página das áreas autenticadas. */
export function PageTitle({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {description ? <p className="mt-1 text-muted-foreground">{description}</p> : null}
      </div>
      {actions ? <div className="flex gap-2">{actions}</div> : null}
    </div>
  );
}
