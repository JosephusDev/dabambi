/**
 * Dados institucionais da Dabambi Consultoria (usados no SEO, rodapé e contactos).
 * Valores de demonstração: substituir pelos reais antes de publicar.
 */
export const site = {
  name: "Dabambi Consultoria",
  shortName: "Dabambi",
  description:
    "Consultoria empresarial no Uíge: planos de negócio, legalização de empresas, contabilidade e fiscalidade, recursos humanos e formação. Marque a sua reunião online.",
  url: (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/$/, ""),
  locale: "pt_AO",
  contactos: {
    email: "geral@dabambiconsultoria.co.ao",
    telefone: "+244 923 000 000",
    telefoneHref: "tel:+244923000000",
    whatsappHref: "https://wa.me/244923000000",
    morada: "Rua Dr. António Agostinho Neto, Bairro Popular, Uíge — Angola",
    horario: "Segunda a sexta, 08:00–17:00",
  },
} as const;
