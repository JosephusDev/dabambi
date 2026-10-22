/**
 * Página interna (só admin) para validar visualmente o design system nos dois modos.
 */
import { DesignShowcase } from "@/components/admin/design-showcase";
import { PageTitle } from "@/components/layout/app-shell";
import { requireRole } from "@/server/auth/session";

export const metadata = { title: "Design system" };

export default async function DesignPage() {
  await requireRole("admin");
  return (
    <div id="design">
      <PageTitle
        title="Design system"
        description="Componentes shadcn/ui com a paleta Dabambi (#E0981A + azul-escuro #14213D), lado a lado nos modos claro e escuro."
      />
      <div className="grid gap-6 xl:grid-cols-2">
        <DesignShowcase mode="light" />
        <DesignShowcase mode="dark" />
      </div>
    </div>
  );
}
