import type { Metadata } from "next";
import { AppShell } from "@/components/layout/app-shell";
import { requireRole } from "@/server/auth/session";

export const metadata: Metadata = {
  title: { default: "Administração", template: "%s | Administração" },
  robots: { index: false },
};

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const ctx = await requireRole("admin");
  return (
    <AppShell role="admin" user={{ name: ctx.name, email: ctx.email }}>
      {children}
    </AppShell>
  );
}
