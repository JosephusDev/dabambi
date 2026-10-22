import type { Metadata } from "next";
import { AppShell } from "@/components/layout/app-shell";
import { requireRole } from "@/server/auth/session";

export const metadata: Metadata = {
  title: { default: "Consultor", template: "%s | Consultor" },
  robots: { index: false },
};

export default async function ConsultorLayout({ children }: LayoutProps<"/consultor">) {
  const ctx = await requireRole("consultor");
  return (
    <AppShell role="consultor" user={{ name: ctx.name, email: ctx.email }}>
      {children}
    </AppShell>
  );
}
