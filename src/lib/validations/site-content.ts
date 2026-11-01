/**
 * Conteúdo editável do site (gestão em /admin/site).
 *
 * Os valores por omissão são os textos actuais do site: enquanto o administrador não editar,
 * nada muda. Cada secção é validada à parte (o formulário guarda uma secção de cada vez).
 * As imagens são ids da tabela `media` (null = usar a imagem de origem em /public).
 */
import { z } from "zod";

const texto = (max: number, min = 1) =>
  z.string().trim().min(min, "Campo obrigatório.").max(max, `Máximo de ${max} caracteres.`);
const imagem = z.uuid().nullable();
const lista = (max: number, itemMax = 80) => z.array(texto(itemMax)).max(max);

export const contactosSchema = z.object({
  telefones: lista(4, 30).min(1, "Indique pelo menos um telefone."),
  whatsapp: z
    .string()
    .trim()
    .regex(/^\+?\d[\d\s]{7,17}$/, "Número inválido (ex.: +244 929 906 658)."),
  email: z.email("E-mail inválido."),
  morada: texto(200),
  referencia: z.string().trim().max(120),
  horario: texto(120),
  mapaUrl: z.union([z.url("Endereço inválido."), z.literal("")]),
  nif: z.string().trim().max(20),
});

export const inicioSchema = z.object({
  etiqueta: texto(80),
  tituloAntes: texto(80),
  tituloDestaque: z.string().trim().max(40),
  tituloDepois: z.string().trim().max(80),
  tituloSublinhado: z.string().trim().max(40),
  subtitulo: texto(400),
  confianca: lista(4, 60),
  /** Banner do topo (imagem ao lado do título). */
  imagemBanner: imagem,
  /** Papel de fundo do topo (opcional; com camada escura para manter o texto legível). */
  fundoBanner: imagem,
  areasTitulo: texto(120),
  areas: z
    .array(z.object({ titulo: texto(60), itens: lista(8, 120) }))
    .min(1)
    .max(6),
  passosTitulo: texto(120),
});

export const sobreSchema = z.object({
  titulo: texto(140),
  descricao: texto(400),
  missao: texto(800),
  visao: texto(800),
  valores: z
    .array(z.object({ titulo: texto(40), texto: texto(200) }))
    .min(1)
    .max(6),
  destaques: lista(6, 60),
  imagem: imagem,
});

export const academiaSchema = z.object({
  visivel: z.boolean(),
  nome: texto(60),
  titulo: texto(140),
  descricao: texto(400),
  etiquetaCurso: z.string().trim().max(40),
  curso: texto(80),
  cursoSubtitulo: z.string().trim().max(80),
  preco: z
    .string()
    .trim()
    .regex(/^\d{1,9}(\.\d{1,2})?$/, "Valor inválido (ex.: 50000)."),
  duracao: z.string().trim().max(40),
  beneficios: lista(6, 60),
  telefones: lista(3, 30),
  whatsapp: z.union([
    z
      .string()
      .trim()
      .regex(/^\+?\d[\d\s]{7,17}$/, "Número inválido."),
    z.literal(""),
  ]),
  email: z.union([z.email("E-mail inválido."), z.literal("")]),
  imagens: z.array(imagem).max(2),
});

export const softwareSchema = z.object({
  visivel: z.boolean(),
  titulo: texto(80),
  marcas: lista(6, 30),
  solucoes: lista(16, 40),
});

export const aparenciaSchema = z.object({
  /** Papel de fundo dos cabeçalhos das páginas internas (Sobre, Serviços, Equipa…). */
  fundoCabecalhos: imagem,
});

export const conteudoSiteSchema = z.object({
  contactos: contactosSchema,
  inicio: inicioSchema,
  sobre: sobreSchema,
  academia: academiaSchema,
  software: softwareSchema,
  aparencia: aparenciaSchema,
});

/** Perfil público de um consultor (página "Equipa"). */
export const perfilPublicoSchema = z.object({
  especialidade: texto(120),
  bio: z.string().trim().max(600, "Máximo de 600 caracteres."),
  fotoId: imagem,
  mostrarNoSite: z.boolean(),
  ordem: z.coerce.number().int().min(0).max(999),
});
export type PerfilPublicoInput = z.input<typeof perfilPublicoSchema>;

export type ConteudoSite = z.infer<typeof conteudoSiteSchema>;
export type SecaoSite = keyof ConteudoSite;
export const SECOES_SITE = Object.keys(conteudoSiteSchema.shape) as SecaoSite[];

/** Conteúdo de origem (o que o site mostrava antes da área de gestão). */
export const CONTEUDO_PADRAO: ConteudoSite = {
  contactos: {
    telefones: ["+244 929 906 658", "+244 914 641 118"],
    whatsapp: "+244 929 906 658",
    email: "dabambi729@gmail.com",
    morada: "Rua Dr. António Agostinho Neto, Centro da Cidade, Uíge — Angola",
    referencia: "Ao lado do Banco Sol",
    horario: "Segunda a sexta, 08:00–17:00",
    mapaUrl: "https://www.google.com/maps/search/?api=1&query=Rua+Dr.+Ant%C3%B3nio+Agostinho+Neto+U%C3%ADge+Angola",
    nif: "541768975",
  },
  inicio: {
    etiqueta: "Consultoria empresarial no centro do Uíge",
    tituloAntes: "A sua empresa",
    tituloDestaque: "organizada",
    tituloDepois: ", legal e pronta para",
    tituloSublinhado: "crescer",
    subtitulo:
      "Tratamos da contabilidade, dos impostos e da legalização, elaboramos o seu plano de negócio e formamos a sua equipa. Agora pode marcar reuniões e acompanhar os pedidos online.",
    confianca: ["Software licenciado pela AGT", "Presencial ou por vídeo", "NIF 541768975"],
    imagemBanner: null,
    fundoBanner: null,
    areasTitulo: "Tudo o que a sua empresa precisa, num só parceiro.",
    areas: [
      {
        titulo: "Contabilidade e impostos",
        itens: [
          "Contabilidade e finanças",
          "Organização contabilística",
          "Fecho de contas",
          "Apuramento de imposto: Selo, IVA, IPU, IRT e IAC",
        ],
      },
      {
        titulo: "Empresas e investimento",
        itens: [
          "Criação e legalização de empresas",
          "Planos de negócio",
          "Projectos de investimento económico",
          "Intermediação de aluguer",
        ],
      },
      { titulo: "Jurídico e pessoas", itens: ["Serviços jurídicos", "Recursos humanos", "Monografias"] },
      {
        titulo: "Formação avançada",
        itens: ["Cursos profissionais 100% práticos", "Estágio profissional", "Dabambi Academia"],
      },
    ],
    passosTitulo: "Sem filas nem telefonemas.",
  },
  sobre: {
    titulo: "Uma consultoria do Uíge, para as empresas do Uíge.",
    descricao:
      "Apoiamos empresas, cooperativas e empreendedores a organizar as contas, cumprir as obrigações fiscais e crescer com segurança.",
    missao:
      "Apoiar a criação, organização e crescimento de negócios sustentáveis na província do Uíge, com consultoria prática em contabilidade, impostos, legalização, gestão, recursos humanos e formação.",
    visao:
      "Ser a consultoria de referência no Norte de Angola, reconhecida pela proximidade, pela qualidade técnica e pelas ferramentas digitais que simplificam a vida dos clientes.",
    valores: [
      {
        titulo: "Proximidade",
        texto: "Conhecemos a realidade das empresas do Uíge e falamos a linguagem de quem empreende.",
      },
      { titulo: "Rigor", texto: "Cumprimos a legislação angolana e entregamos trabalho verificável." },
      { titulo: "Confidencialidade", texto: "Os dados dos clientes são tratados com segurança e sigilo." },
      { titulo: "Compromisso", texto: "Acompanhamos cada pedido até ao fim, com prazos claros." },
    ],
    destaques: [
      "Software licenciado pela AGT",
      "NIF 541768975",
      "Formação com estágio profissional",
      "Ao lado do Banco Sol",
    ],
    imagem: null,
  },
  academia: {
    visivel: true,
    nome: "Dabambi Academia",
    titulo: "Cursos profissionais avançados, 100% práticos.",
    descricao: "Formação para quem quer trabalhar em contabilidade e gestão, com os programas que as empresas usam.",
    etiquetaCurso: "Inscrições abertas",
    curso: "Contabilidade Sénior",
    cursoSubtitulo: "Primavera e Excel",
    preco: "50000",
    duracao: "30 dias",
    beneficios: ["100% prático", "Internet grátis", "Estágio profissional"],
    telefones: ["945 608 638", "938 374 916"],
    whatsapp: "+244 945 608 638",
    email: "dabambiacademia@gmail.com",
    imagens: [null, null],
  },
  software: {
    visivel: true,
    titulo: "Software de gestão licenciado pela AGT",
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
  aparencia: { fundoCabecalhos: null },
};

/** "+244 929 906 658" → "tel:+244929906658" */
export function telHref(telefone: string): string {
  const d = telefone.replace(/[^\d+]/g, "");
  return `tel:${d.startsWith("+") ? d : `+244${d}`}`;
}

/** "+244 929 906 658" → "https://wa.me/244929906658" */
export function whatsappHref(numero: string): string {
  const d = numero.replace(/\D/g, "");
  return `https://wa.me/${d.length === 9 ? `244${d}` : d}`;
}

/** URL pública de uma imagem da biblioteca. */
export function mediaUrl(id: string): string {
  return `/api/media/${id}`;
}
