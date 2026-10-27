import { Suspense } from "react";
import { PageTitle } from "@/components/layout/app-shell";
import { MessagesView } from "@/components/messages/messages-view";
import { Skeleton } from "@/components/ui/skeleton";
import { requireConsultant } from "@/server/auth/session";

export const metadata = { title: "Mensagens" };

export default async function ConsultorMensagensPage() {
  await requireConsultant();
  return (
    <>
      <PageTitle title="Mensagens" description="Conversas com os seus clientes." />
      <Suspense fallback={<Skeleton className="h-[480px] w-full rounded-xl" />}>
        <MessagesView perfil="consultor" />
      </Suspense>
    </>
  );
}
