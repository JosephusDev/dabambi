import type { MetadataRoute } from "next";
import { site } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Áreas privadas e API não devem ser indexadas.
      disallow: ["/admin", "/consultor", "/cliente", "/api", "/area-reservada"],
    },
    sitemap: `${site.url}/sitemap.xml`,
  };
}
