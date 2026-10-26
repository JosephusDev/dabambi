/**
 * Dados institucionais da Dabambi Consultoria (SEO, cabeçalho, rodapé e contactos).
 * Fonte: folhetos oficiais da empresa (public/images).
 */
export const site = {
  name: "Dabambi Consultoria",
  shortName: "Dabambi",
  description:
    "Consultoria empresarial no Uíge: contabilidade e finanças, impostos, criação e legalização de empresas, planos de negócio, recursos humanos, formação e software de gestão licenciado pela AGT.",
  url: (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/$/, ""),
  locale: "pt_AO",
  nif: "541768975",
  contactos: {
    email: "dabambi729@gmail.com",
    telefones: [
      { label: "+244 929 906 658", href: "tel:+244929906658" },
      { label: "+244 914 641 118", href: "tel:+244914641118" },
    ],
    whatsappHref: "https://wa.me/244929906658",
    morada: "Rua Dr. António Agostinho Neto, Centro da Cidade, Uíge — Angola",
    referencia: "Ao lado do Banco Sol",
    mapaHref: "https://www.google.com/maps/search/?api=1&query=Rua+Dr.+Ant%C3%B3nio+Agostinho+Neto+U%C3%ADge+Angola",
    horario: "Segunda a sexta, 08:00–17:00",
  },
  academia: {
    nome: "Dabambi Academia",
    email: "dabambiacademia@gmail.com",
    telefones: [
      { label: "945 608 638", href: "tel:+244945608638" },
      { label: "938 374 916", href: "tel:+244938374916" },
    ],
    whatsappHref: "https://wa.me/244945608638",
  },
  /** Software de gestão licenciado pela AGT que a Dabambi comercializa. */
  software: {
    marcas: ["Primavera", "XD Software"],
    solucoes: [
      "Comércio e stock",
      "Armazém",
      "Restaurante",
      "Prestação de serviços",
      "Hotelaria",
      "Gestão hospitalar",
      "Recursos humanos",
      "Gestão escolar",
      "Contabilidade",
    ],
  },
} as const;
