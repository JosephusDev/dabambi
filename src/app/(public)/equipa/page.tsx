import type { Metadata } from "next";
import Image from "next/image";
import { PageHeader } from "@/components/public/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { initials } from "@/lib/format";
import { mediaUrl } from "@/lib/validations/site-content";
import { db } from "@/server/db/client";
import { listPublicTeam } from "@/server/services/catalog";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Equipa",
  description: "Conheça os consultores da Dabambi Consultoria.",
};

export default async function EquipaPage() {
  const equipa = await listPublicTeam(db);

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
            {equipa.map((c, i) => (
              <li key={c.id} data-surgir style={{ "--atraso": i % 3 } as React.CSSProperties}>
                <Card className="h-full">
                  <CardHeader className="flex flex-row items-center gap-4">
                    <span className="relative flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-full bg-navy text-xl font-semibold text-navy-foreground">
                      {c.fotoId ? (
                        <Image
                          src={mediaUrl(c.fotoId)}
                          alt={`Fotografia de ${c.nome}`}
                          fill
                          sizes="80px"
                          className="object-cover"
                        />
                      ) : (
                        <span aria-hidden>{initials(c.nome)}</span>
                      )}
                    </span>
                    <div>
                      <CardTitle>
                        <h2 className="text-lg">{c.nome}</h2>
                      </CardTitle>
                      <CardDescription className="text-brand-blue">{c.especialidade}</CardDescription>
                    </div>
                  </CardHeader>
                  {c.bio ? (
                    <CardContent>
                      <p className="text-sm whitespace-pre-line text-muted-foreground">{c.bio}</p>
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
