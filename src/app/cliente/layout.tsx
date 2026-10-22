import type { Metadata } from "next";
import { AppShell } from "@/components/layout/app-shell";
import { requireRole } from "@/server/auth/session";

export const metadata: Metadata = {
  title: { default: "Área do cliente", template: "%s | Área do cliente" },
  robots: { index: false },
};

export default async function ClienteLayout({ children }: LayoutProps<"/cliente">) {
  // Segunda camada de defesa: valida sessão e perfil no servidor.
  const ctx = await requireRole("cliente");
  return (
    <AppShell role="cliente" user={{ name: ctx.name, email: ctx.email }}>
      {children}
    </AppShell>
  );
}
