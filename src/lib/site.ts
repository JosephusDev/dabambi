/**
 * Dados fixos da Dabambi Consultoria (nome, endereço do site e SEO).
 * Contactos, NIF, textos e imagens são editáveis pelo administrador em /admin/site
 * (ver src/lib/validations/site-content.ts e src/server/site.ts).
 */
export const site = {
  name: "Dabambi Consultoria",
  shortName: "Dabambi",
  description:
    "Consultoria empresarial no Uíge: contabilidade e finanças, impostos, criação e legalização de empresas, planos de negócio, recursos humanos, formação e software de gestão licenciado pela AGT.",
  url: (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/$/, ""),
  locale: "pt_AO",
} as const;
