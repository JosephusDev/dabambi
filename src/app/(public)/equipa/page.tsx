import type { Metadata } from "next";
import Image from "next/image";
import type { CSSProperties } from "react";
import { PageHeader } from "@/components/public/page-header";
import { initials } from "@/lib/format";
import { cn } from "@/lib/utils";
import { mediaUrl } from "@/lib/validations/site-content";
import { db } from "@/server/db/client";
import { listPublicTeam } from "@/server/services/catalog";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Equipa",
  description: "Conheça os consultores da Dabambi Consultoria.",
};

/** Cores sólidas da marca para o fundo de quem ainda não tem fotografia. */
const FUNDOS = ["bg-noite text-white", "bg-ouro text-ouro-tinta", "bg-azul text-white"] as const;

export default async function EquipaPage() {
  const equipa = await listPublicTeam(db);

  return (
    <>
      <PageHeader
        eyebrow="Equipa"
        title="A nossa equipa"
        description="Consultores com experiência no tecido empresarial do Uíge."
      />
      <div className="contentor pt-[clamp(2.5rem,2rem+3vw,4.5rem)] pb-[clamp(4rem,3rem+5vw,8rem)]">
        {equipa.length === 0 ? (
          <p className="text-tinta-suave">A equipa será apresentada brevemente.</p>
        ) : (
          <ul className="grid gap-x-4 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {equipa.map((c, i) => (
              <li key={c.id} data-surgir style={{ "--atraso": i % 3 } as CSSProperties} className="group">
                <div
                  className={cn(
                    "relative flex aspect-[4/5] items-center justify-center overflow-hidden rounded-[2rem]",
                    FUNDOS[i % FUNDOS.length],
                  )}
                >
                  {c.fotoId ? (
                    <Image
                      src={mediaUrl(c.fotoId)}
                      alt={`Fotografia de ${c.nome}`}
                      fill
                      sizes="(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw"
                      className="object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                  ) : (
                    <span
                      aria-hidden
                      className="font-[family-name:var(--font-display)] text-8xl font-bold tracking-tight transition-transform duration-700 group-hover:scale-110"
                    >
                      {initials(c.nome)}
                    </span>
                  )}
                </div>
                <h2 className="mt-6 texto-subtitulo">{c.nome}</h2>
                <p className="mt-1 font-medium text-azul">{c.especialidade}</p>
                {c.bio ? <p className="mt-3 text-sm whitespace-pre-line text-tinta-suave">{c.bio}</p> : null}
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
