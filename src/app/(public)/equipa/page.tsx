import type { Metadata } from "next";
import { PageHeader } from "@/components/public/page-header";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { initials } from "@/lib/format";
import { db } from "@/server/db/client";
import { listTeam } from "@/server/services/catalog";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Equipa",
  description: "Conheça os consultores da Dabambi Consultoria.",
};

export default async function EquipaPage() {
  const equipa = await listTeam(db);

  return (
    <>
      <PageHeader
        eyebrow="Equipa"
        title="A nossa equipa"
        description="Consultores com experiência no tecido empresarial do Uíge."
      />
      <div className="mx-auto max-w-6xl px-4 py-12">
        {equipa.length === 0 ? (
          <p className="text-muted-foreground">A equipa será apresentada brevemente.</p>
        ) : (
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {equipa.map((c) => (
              <li key={c.id}>
                <Card className="h-full">
                  <CardHeader className="flex flex-row items-center gap-4">
                    <Avatar className="size-14">
                      <AvatarFallback className="bg-navy text-lg text-navy-foreground">
                        {initials(c.nome)}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <CardTitle>
                        <h2 className="text-lg">{c.nome}</h2>
                      </CardTitle>
                      <CardDescription className="text-brand-blue">{c.especialidade}</CardDescription>
                    </div>
                  </CardHeader>
                  {c.bio ? (
                    <CardContent>
                      <p className="text-sm text-muted-foreground">{c.bio}</p>
                    </CardContent>
                  ) : null}
                </Card>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
