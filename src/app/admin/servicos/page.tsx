import { Plus } from "lucide-react";
import { PageTitle } from "@/components/layout/app-shell";
import { ServiceDialog } from "@/components/services-admin/service-dialog";
import { ServicesTable } from "@/components/services-admin/services-table";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/server/auth/session";
import { db } from "@/server/db/client";
import { listAllServices } from "@/server/services/catalog";

export const metadata = { title: "Serviços" };

export default async function ServicosAdminPage() {
  await requireRole("admin");
  const servicos = await listAllServices(db);

  return (
    <>
      <PageTitle
        title="Serviços"
        description="Catálogo mostrado no site e usado nas marcações e propostas."
        actions={
          <ServiceDialog
            trigger={
              <Button>
                <Plus aria-hidden /> Novo serviço
              </Button>
            }
          />
        }
      />
      <ServicesTable data={servicos} />
    </>
  );
}
