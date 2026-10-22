import type { MetadataRoute } from "next";
import { site } from "@/lib/site";
import { db } from "@/server/db/client";
import { listActiveServices } from "@/server/services/catalog";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const estaticas = ["", "/sobre", "/servicos", "/equipa", "/contactos", "/privacidade"].map((path) => ({
    url: `${site.url}${path}`,
    changeFrequency: "monthly" as const,
    priority: path === "" ? 1 : 0.7,
  }));

  const servicos = await listActiveServices(db);
  return [
    ...estaticas,
    ...servicos.map((s) => ({
      url: `${site.url}/servicos/${s.slug}`,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
  ];
}
