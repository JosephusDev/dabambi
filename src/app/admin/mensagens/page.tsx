import { Suspense } from "react";
import { PageTitle } from "@/components/layout/app-shell";
import { MessagesView } from "@/components/messages/messages-view";
import { Skeleton } from "@/components/ui/skeleton";
import { requireRole } from "@/server/auth/session";

export const metadata = { title: "Mensagens" };

export default async function AdminMensagensPage() {
  await requireRole("admin");
  return (
    <>
      <PageTitle title="Mensagens" description="Conversas dirigidas à Administração e supervisão das restantes." />
      <Suspense fallback={<Skeleton className="h-[480px] w-full rounded-xl" />}>
        <MessagesView perfil="admin" />
      </Suspense>
    </>
  );
}
