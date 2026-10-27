import { Suspense } from "react";
import { PageTitle } from "@/components/layout/app-shell";
import { MessagesView } from "@/components/messages/messages-view";
import { Skeleton } from "@/components/ui/skeleton";
import { requireClient } from "@/server/auth/session";
import { db } from "@/server/db/client";
import { listTeam } from "@/server/services/catalog";

export const metadata = { title: "Mensagens" };

export default async function MensagensPage() {
  await requireClient();
  const equipa = await listTeam(db);
  return (
    <>
      <PageTitle title="Mensagens" description="Fale com o seu consultor ou com a administração." />
      <Suspense fallback={<Skeleton className="h-[480px] w-full rounded-xl" />}>
        <MessagesView perfil="cliente" consultores={equipa.map((c) => ({ id: c.id, nome: c.nome }))} />
      </Suspense>
    </>
  );
}
