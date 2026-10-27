/**
 * Seed IDEMPOTENTE com dados fictícios realistas (pode correr-se várias vezes).
 *
 *   bun run db:seed
 *
 * - Utilizadores, fichas, serviços e disponibilidade: "upsert" por chave natural (e-mail, slug…).
 * - Dados transaccionais (marcações, pedidos, propostas, mensagens): só são criados se
 *   ainda não houver marcações, para não duplicar nem apagar dados criados nos testes manuais.
 *
 * Todos os nomes, empresas e NIF são fictícios.
 */
import { randomUUID } from "node:crypto";
import { TZDate } from "@date-fns/tz";
import { hashPassword } from "better-auth/crypto";
import { count, eq, lt } from "drizzle-orm";
import { TIMEZONE } from "@/lib/format";
import { fromCents, proposalTotalCents } from "@/lib/money";
import type { Role } from "@/lib/roles";
import { nextProposalNumber } from "@/server/services/proposal-number";
import { db } from "./client";
import {
  account,
  appointments,
  availabilities,
  clients,
  consultants,
  contactRequests,
  conversations,
  feedback,
  messages,
  notifications,
  proposalItems,
  proposals,
  serviceRequestEvents,
  serviceRequests,
  services,
  user,
} from "./schema";
import type { EstadoMarcacao, EstadoPedido, EstadoProposta, Modalidade, TipoCliente } from "./schema/enums";

/** Palavra-passe de TODAS as contas de demonstração (documentada no README). */
export const DEMO_PASSWORD = "Dabambi@2026";

// ───────────────────────── Dados ─────────────────────────

const SERVICOS = [
  {
    slug: "planos-de-negocio",
    nome: "Planos de negócio",
    duracaoMin: 90,
    precoReferencia: "150000.00",
    descricao:
      "Elaboração de planos de negócio e estudos de viabilidade para investidores, bancos e programas de financiamento (ex.: PAC, BDA), com projecções financeiras e análise de mercado local.",
  },
  {
    slug: "gestao-e-organizacao",
    nome: "Gestão e organização",
    duracaoMin: 60,
    precoReferencia: "120000.00",
    descricao:
      "Diagnóstico organizacional, definição de processos, organigramas e indicadores de gestão para pequenas e médias empresas.",
  },
  {
    slug: "constituicao-e-legalizacao-de-empresas",
    nome: "Constituição e legalização de empresas",
    duracaoMin: 60,
    precoReferencia: "85000.00",
    descricao:
      "Acompanhamento completo na constituição da empresa (Guiché Único/BUE), alvarás, licenças e registo na AGT e no INSS.",
  },
  {
    slug: "consultoria-contabilistica-e-fiscal",
    nome: "Consultoria contabilística e fiscal",
    duracaoMin: 60,
    precoReferencia: "95000.00",
    descricao:
      "Organização da contabilidade, declarações fiscais (IVA, Imposto Industrial, IRT), regularização junto da AGT e apoio em inspecções.",
  },
  {
    slug: "formacao-profissional",
    nome: "Formação profissional",
    duracaoMin: 120,
    precoReferencia: "60000.00",
    descricao:
      "Formações práticas em gestão, empreendedorismo, atendimento ao cliente e informática de gestão, em sala ou na própria empresa.",
  },
  {
    slug: "recursos-humanos",
    nome: "Recursos humanos",
    duracaoMin: 60,
    precoReferencia: "75000.00",
    descricao:
      "Recrutamento e selecção, contratos de trabalho conforme a Lei Geral do Trabalho, processamento salarial e avaliação de desempenho.",
  },
] as const;

type SlugServico = (typeof SERVICOS)[number]["slug"];

/** Disponibilidade semanal: os mesmos turnos (hora local de Luanda) em vários dias da semana. */
type Turno = [diaSemana: number, horaInicio: string, horaFim: string];
const turnos = (dias: number[], ...intervalos: [string, string][]): Turno[] =>
  dias.flatMap((d) => intervalos.map(([inicio, fim]): Turno => [d, inicio, fim]));

const ADMIN = { name: "Esperança Dabambi Lopes", email: "admin@dabambi.test", phone: "+244923100100" };

const CONSULTORES = [
  {
    name: "Kiala Mateus Nzinga",
    email: "kiala.nzinga@dabambi.test",
    phone: "+244923100201",
    especialidade: "Planos de negócio e gestão estratégica",
    bio: "Economista com 12 anos de experiência no apoio a PME do Uíge e do Negage na obtenção de financiamento.",
    horario: turnos([1, 2, 3, 4, 5], ["08:00", "12:00"], ["14:00", "17:00"]),
  },
  {
    name: "Teresa Lukeni Mbala",
    email: "teresa.mbala@dabambi.test",
    phone: "+244923100202",
    especialidade: "Contabilidade e fiscalidade",
    bio: "Contabilista certificada pela OCPCA, especialista em IVA e na regularização fiscal de empresas familiares.",
    horario: turnos([1, 2, 3, 4, 5], ["08:30", "12:30"], ["14:00", "16:30"]),
  },
  {
    name: "Domingos Ndombele Garcia",
    email: "domingos.garcia@dabambi.test",
    phone: "+244923100203",
    especialidade: "Recursos humanos e formação",
    bio: "Gestor de recursos humanos e formador certificado pelo INEFOP, com foco em equipas do comércio e da hotelaria.",
    horario: turnos([1, 2, 3, 4], ["09:00", "13:00"], ["14:00", "16:00"]),
  },
] as const;

type ClienteSeed = {
  name: string;
  email: string;
  phone: string;
  tipo: TipoCliente;
  nomeEmpresa?: string;
  nif: string;
  endereco: string;
};

const CLIENTES: ClienteSeed[] = [
  {
    name: "Afonso Nsimba Kiala",
    email: "afonso.nsimba@exemplo.test",
    phone: "+244924200301",
    tipo: "empresa",
    nomeEmpresa: "Comercial Kimpa Vita, Lda",
    nif: "5417001234",
    endereco: "Rua do Comércio, n.º 12, Uíge",
  },
  {
    name: "Rosa Mbuta Fernandes",
    email: "rosa.fernandes@exemplo.test",
    phone: "+244924200302",
    tipo: "empresa",
    nomeEmpresa: "Agro-Pecuária Serra do Pingano, Lda",
    nif: "5417002345",
    endereco: "Estrada Uíge–Songo, km 8",
  },
  {
    name: "Paulo Makiese Tomás",
    email: "paulo.tomas@exemplo.test",
    phone: "+244924200303",
    tipo: "empresa",
    nomeEmpresa: "Farmácia Esperança do Uíge",
    nif: "5417003456",
    endereco: "Avenida da Independência, Uíge",
  },
  {
    name: "Mário Kinkela Diogo",
    email: "mario.diogo@exemplo.test",
    phone: "+244924200304",
    tipo: "empresa",
    nomeEmpresa: "Transportes Negage Express, Lda",
    nif: "5417004567",
    endereco: "Bairro Quilomosso, Negage",
  },
  {
    name: "Helena Nzuzi Pedro",
    email: "helena.pedro@exemplo.test",
    phone: "+244924200305",
    tipo: "empresa",
    nomeEmpresa: "Hotel Encoje Uíge",
    nif: "5417005678",
    endereco: "Largo 4 de Janeiro, Uíge",
  },
  {
    name: "João Lusala André",
    email: "joao.andre@exemplo.test",
    phone: "+244924200306",
    tipo: "empresa",
    nomeEmpresa: "Padaria Pão Quente do Kitexe",
    nif: "5417006789",
    endereco: "Centro do Quitexe",
  },
  {
    name: "Ana Paula Ngunga",
    email: "ana.ngunga@exemplo.test",
    phone: "+244924200307",
    tipo: "particular",
    nif: "006123456UE041",
    endereco: "Bairro Papelão, Uíge",
  },
  {
    name: "Bernardo Nlandu Sebastião",
    email: "bernardo.sebastiao@exemplo.test",
    phone: "+244924200308",
    tipo: "particular",
    nif: "007234567UE042",
    endereco: "Bairro Dunga, Uíge",
  },
  {
    name: "Celeste Wanga Manuel",
    email: "celeste.manuel@exemplo.test",
    phone: "+244924200309",
    tipo: "particular",
    nif: "008345678UE043",
    endereco: "Bairro Candombe Velho, Uíge",
  },
  {
    name: "Eduardo Mpanzu Samba",
    email: "eduardo.samba@exemplo.test",
    phone: "+244924200310",
    tipo: "particular",
    nif: "009456789UE044",
    endereco: "Sanza Pombo, sede",
  },
];

// ───────────────────────── Auxiliares ─────────────────────────

/** Data/hora local de Luanda, `offsetDias` a partir de hoje, avançando para um dia útil. */
function luanda(offsetDias: number, hhmm: string): Date {
  const hoje = new TZDate(Date.now(), TIMEZONE);
  const d = new TZDate(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + offsetDias, 0, 0, TIMEZONE);
  // Sábado → segunda; domingo → segunda (para respeitar a disponibilidade dos consultores).
  const dia = d.getDay();
  if (dia === 6) d.setDate(d.getDate() + 2);
  if (dia === 0) d.setDate(d.getDate() + 1);
  const [h = 0, m = 0] = hhmm.split(":").map(Number);
  d.setHours(h, m, 0, 0);
  return new Date(d.getTime());
}

/** Data (AAAA-MM-DD) em Luanda daqui a N dias, para colunas `date`. */
function dataLuanda(offsetDias: number): string {
  const d = luanda(offsetDias, "12:00");
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIMEZONE }).format(d);
}

const addMin = (d: Date, min: number) => new Date(d.getTime() + min * 60_000);

let passwordHash: string | null = null;

/** Cria (ou reutiliza) uma conta com e-mail verificado e palavra-passe de demonstração. */
async function upsertUser(u: { name: string; email: string; phone: string; role: Role }): Promise<string> {
  const existente = await db.query.user.findFirst({ columns: { id: true }, where: eq(user.email, u.email) });
  if (existente) {
    await db.update(user).set({ name: u.name, role: u.role, phone: u.phone }).where(eq(user.id, existente.id));
    return existente.id;
  }
  passwordHash ??= await hashPassword(DEMO_PASSWORD);
  const id = randomUUID();
  await db.insert(user).values({
    id,
    name: u.name,
    email: u.email,
    emailVerified: true,
    role: u.role,
    phone: u.phone,
  });
  await db.insert(account).values({
    id: randomUUID(),
    accountId: id,
    providerId: "credential",
    userId: id,
    password: passwordHash,
    updatedAt: new Date(),
  });
  return id;
}

// ───────────────────────── Seed ─────────────────────────

async function main() {
  console.log("A semear a base de dados…");

  // 1) Serviços (upsert por slug)
  const servicoIds = {} as Record<SlugServico, { id: string; duracaoMin: number; preco: string; nome: string }>;
  for (const s of SERVICOS) {
    const [row] = await db
      .insert(services)
      .values({ ...s, ativo: true })
      .onConflictDoUpdate({
        target: services.slug,
        set: { nome: s.nome, descricao: s.descricao, precoReferencia: s.precoReferencia, duracaoMin: s.duracaoMin },
      })
      .returning({ id: services.id });
    if (!row) throw new Error(`Falha no serviço ${s.slug}`);
    servicoIds[s.slug] = { id: row.id, duracaoMin: s.duracaoMin, preco: s.precoReferencia, nome: s.nome };
  }

  // 2) Administrador
  const adminId = await upsertUser({ ...ADMIN, role: "admin" });

  // 3) Consultores + disponibilidade (substituída por completo, por ser configuração)
  const consultorIds: { id: string; userId: string }[] = [];
  for (const c of CONSULTORES) {
    const userId = await upsertUser({ name: c.name, email: c.email, phone: c.phone, role: "consultor" });
    const [row] = await db
      .insert(consultants)
      .values({ userId, especialidade: c.especialidade, bio: c.bio })
      .onConflictDoUpdate({ target: consultants.userId, set: { especialidade: c.especialidade, bio: c.bio } })
      .returning({ id: consultants.id });
    if (!row) throw new Error(`Falha no consultor ${c.email}`);
    await db.delete(availabilities).where(eq(availabilities.consultantId, row.id));
    await db
      .insert(availabilities)
      .values(
        c.horario.map(([diaSemana, horaInicio, horaFim]) => ({ consultantId: row.id, diaSemana, horaInicio, horaFim })),
      );
    consultorIds.push({ id: row.id, userId });
  }

  // 4) Clientes
  const clienteIds: { id: string; userId: string }[] = [];
  for (const c of CLIENTES) {
    const userId = await upsertUser({ name: c.name, email: c.email, phone: c.phone, role: "cliente" });
    const [row] = await db
      .insert(clients)
      .values({
        userId,
        tipo: c.tipo,
        nomeEmpresa: c.nomeEmpresa ?? null,
        nif: c.nif,
        endereco: c.endereco,
        provincia: "Uíge",
        consentimentoEm: new Date(),
      })
      .onConflictDoUpdate({
        target: clients.userId,
        set: { tipo: c.tipo, nomeEmpresa: c.nomeEmpresa ?? null, endereco: c.endereco },
      })
      .returning({ id: clients.id });
    if (!row) throw new Error(`Falha no cliente ${c.email}`);
    clienteIds.push({ id: row.id, userId });
  }

  // 5) Histórico de ~6 meses para o painel e os relatórios (idempotente à parte)
  await seedHistorico(
    servicoIds,
    consultorIds.map((c) => c.id),
    clienteIds.map((c) => c.id),
  );

  // 6) Dados transaccionais — só na primeira execução
  const [{ total } = { total: 0 }] = await db.select({ total: count() }).from(appointments);
  if (total > 0) {
    console.log(`Já existem ${total} marcações: dados transaccionais mantidos.`);
    return;
  }

  const K = (i: number) => consultorIds[i] as { id: string; userId: string };
  const C = (i: number) => clienteIds[i] as { id: string; userId: string };

  // 5.1) Marcações em todos os estados (sem sobreposições por consultor)
  type M = [
    consultor: number,
    cliente: number,
    servico: SlugServico,
    dia: number,
    hora: string,
    estado: EstadoMarcacao,
    modalidade: Modalidade,
  ];
  const MARCACOES: M[] = [
    [0, 0, "planos-de-negocio", -14, "09:00", "concluida", "presencial"],
    [1, 1, "consultoria-contabilistica-e-fiscal", -10, "10:00", "concluida", "videoconferencia"],
    [2, 6, "recursos-humanos", -7, "09:00", "concluida", "presencial"],
    [0, 2, "gestao-e-organizacao", -5, "14:00", "cancelada", "presencial"],
    [1, 3, "consultoria-contabilistica-e-fiscal", -3, "08:30", "concluida", "presencial"],
    [0, 4, "planos-de-negocio", 1, "09:00", "confirmada", "presencial"],
    [1, 5, "consultoria-contabilistica-e-fiscal", 1, "10:00", "pendente", "videoconferencia"],
    [2, 7, "formacao-profissional", 2, "09:00", "pendente", "videoconferencia"],
    [0, 8, "constituicao-e-legalizacao-de-empresas", 3, "14:00", "reagendada", "presencial"],
    [1, 9, "consultoria-contabilistica-e-fiscal", 4, "08:30", "confirmada", "presencial"],
    [0, 0, "gestao-e-organizacao", 6, "10:00", "pendente", "presencial"],
  ];

  const marcacoes = await db
    .insert(appointments)
    .values(
      MARCACOES.map(([k, c, s, dia, hora, estado, modalidade]) => {
        const inicio = luanda(dia, hora);
        return {
          consultantId: K(k).id,
          clientId: C(c).id,
          serviceId: servicoIds[s].id,
          inicio,
          fim: addMin(inicio, servicoIds[s].duracaoMin),
          estado,
          modalidade,
          linkVideo: modalidade === "videoconferencia" ? "https://meet.jit.si/dabambi-demo-reuniao" : null,
          observacoes: estado === "cancelada" ? "Cancelada a pedido do cliente." : null,
          resumoAtendimento:
            estado === "concluida" ? "Levantamento das necessidades e definição dos próximos passos." : null,
        };
      }),
    )
    .returning({ id: appointments.id, estado: appointments.estado });

  // 5.2) Feedback de duas marcações concluídas (a terceira fica por avaliar, para testar o RF15)
  const concluidas = marcacoes.filter((m) => m.estado === "concluida");
  await db.insert(feedback).values([
    { appointmentId: (concluidas[0] as { id: string }).id, nota: 5, comentario: "Muito profissional e claro." },
    {
      appointmentId: (concluidas[1] as { id: string }).id,
      nota: 4,
      comentario: "Boa reunião, faltou só o resumo por escrito.",
    },
  ]);

  // 5.3) Pedidos com histórico de estados
  type P = [cliente: number, consultor: number, servico: SlugServico, titulo: string, percurso: EstadoPedido[]];
  const PEDIDOS: P[] = [
    [
      0,
      0,
      "planos-de-negocio",
      "Plano de negócio para expansão da loja",
      ["recebido", "em_analise", "proposta_enviada", "em_execucao"],
    ],
    [
      1,
      1,
      "consultoria-contabilistica-e-fiscal",
      "Regularização fiscal do exercício de 2025",
      ["recebido", "em_analise", "proposta_enviada"],
    ],
    [4, 0, "planos-de-negocio", "Plano de negócio para financiamento bancário", ["recebido", "em_analise"]],
    [6, 2, "recursos-humanos", "Recrutamento de três técnicos de vendas", ["recebido"]],
    [
      3,
      1,
      "consultoria-contabilistica-e-fiscal",
      "Organização da contabilidade mensal",
      ["recebido", "em_analise", "proposta_enviada", "em_execucao", "concluido"],
    ],
  ];
  const pedidoIds: string[] = [];
  for (const [c, k, s, titulo, percurso] of PEDIDOS) {
    const [pedido] = await db
      .insert(serviceRequests)
      .values({
        clientId: C(c).id,
        consultantId: K(k).id,
        serviceId: servicoIds[s].id,
        titulo,
        descricao: "Pedido registado no seed de demonstração.",
        estado: percurso[percurso.length - 1] as EstadoPedido,
      })
      .returning({ id: serviceRequests.id });
    if (!pedido) throw new Error("Falha no pedido");
    pedidoIds.push(pedido.id);
    await db.insert(serviceRequestEvents).values(
      percurso.map((estado, i) => ({
        requestId: pedido.id,
        estadoAnterior: i === 0 ? null : (percurso[i - 1] as EstadoPedido),
        estadoNovo: estado,
        autorId: i === 0 ? C(c).userId : K(k).userId,
        criadoEm: luanda(-20 + i * 3, "10:00"),
      })),
    );
  }

  // 5.4) Propostas nos quatro estados (numeração e totais calculados como na aplicação)
  type Item = [servico: SlugServico, quantidade: number, desconto: string];
  type Prop = [cliente: number, consultor: number, pedido: number | null, estado: EstadoProposta, itens: Item[]];
  const PROPOSTAS: Prop[] = [
    [
      0,
      0,
      0,
      "aceite",
      [
        ["planos-de-negocio", 1, "0"],
        ["gestao-e-organizacao", 2, "10"],
      ],
    ],
    [1, 1, 1, "enviada", [["consultoria-contabilistica-e-fiscal", 3, "5"]]],
    [4, 0, 2, "rascunho", [["planos-de-negocio", 1, "0"]]],
    [
      6,
      2,
      3,
      "recusada",
      [
        ["recursos-humanos", 1, "0"],
        ["formacao-profissional", 2, "15"],
      ],
    ],
  ];
  const numerosPropostas: string[] = [];
  for (const [c, k, p, estado, itens] of PROPOSTAS) {
    await db.transaction(async (tx) => {
      const linhas = itens.map(([s, quantidade, desconto]) => ({
        serviceId: servicoIds[s].id,
        descricao: servicoIds[s].nome,
        quantidade,
        precoUnitario: servicoIds[s].preco,
        desconto,
      }));
      const numero = await nextProposalNumber(tx);
      numerosPropostas.push(numero);
      const enviada = estado !== "rascunho";
      const [prop] = await tx
        .insert(proposals)
        .values({
          numero,
          clientId: C(c).id,
          consultantId: K(k).id,
          requestId: p === null ? null : (pedidoIds[p] ?? null),
          estado,
          total: fromCents(proposalTotalCents(linhas)),
          validade: dataLuanda(30),
          enviadaEm: enviada ? luanda(-8, "11:00") : null,
          respondidaEm: estado === "aceite" || estado === "recusada" ? luanda(-6, "15:00") : null,
        })
        .returning({ id: proposals.id });
      if (!prop) throw new Error("Falha na proposta");
      await tx.insert(proposalItems).values(linhas.map((l) => ({ ...l, proposalId: prop.id })));
    });
  }

  // 5.5) Conversas e mensagens
  const [conv1] = await db
    .insert(conversations)
    .values({ clientId: C(0).id, consultantId: K(0).id, assunto: "Plano de negócio — documentos em falta" })
    .returning({ id: conversations.id });
  const [conv2] = await db
    .insert(conversations)
    .values({ clientId: C(1).id, consultantId: null, assunto: "Pedido de recibo da última reunião" })
    .returning({ id: conversations.id });
  if (!conv1 || !conv2) throw new Error("Falha nas conversas");
  await db.insert(messages).values([
    {
      conversationId: conv1.id,
      senderId: K(0).userId,
      conteudo: "Bom dia, Sr. Afonso. Para avançarmos, preciso dos balancetes dos últimos dois anos.",
      criadoEm: luanda(-4, "09:15"),
      lidaEm: luanda(-4, "10:00"),
    },
    {
      conversationId: conv1.id,
      senderId: C(0).userId,
      conteudo: "Bom dia, Dr. Kiala. Envio-os hoje pela área de documentos.",
      criadoEm: luanda(-4, "10:05"),
      lidaEm: luanda(-4, "11:00"),
    },
    {
      conversationId: conv1.id,
      senderId: K(0).userId,
      conteudo: "Recebidos, obrigado. Na próxima reunião revemos as projecções.",
      criadoEm: luanda(-3, "08:40"),
      lidaEm: null,
    },
    {
      conversationId: conv2.id,
      senderId: C(1).userId,
      conteudo: "Boa tarde. Podem enviar-me o recibo da consultoria fiscal?",
      criadoEm: luanda(-2, "15:30"),
      lidaEm: null,
    },
  ]);

  // 5.6) Notificações internas
  await db.insert(notifications).values([
    {
      userId: C(0).userId,
      tipo: "mensagem",
      titulo: "Nova mensagem de Kiala Mateus Nzinga",
      link: "/cliente/mensagens",
    },
    {
      userId: C(1).userId,
      tipo: "proposta",
      titulo: `Recebeu a proposta ${numerosPropostas[1]}`,
      link: "/cliente/propostas",
    },
    { userId: K(1).userId, tipo: "marcacao", titulo: "Nova marcação pendente de confirmação", link: "/consultor" },
    { userId: adminId, tipo: "mensagem", titulo: "Nova mensagem para a administração", link: "/admin" },
  ]);

  // 5.7) Pedidos de contacto
  await db.insert(contactRequests).values([
    {
      nome: "Lourenço Ndongala",
      email: "lourenco.ndongala@exemplo.test",
      telefone: "+244925300401",
      mensagem: "Gostaria de saber o preço para legalizar uma cantina no Negage.",
      estado: "novo",
    },
    {
      nome: "Marta Kiluange",
      email: "marta.kiluange@exemplo.test",
      telefone: null,
      mensagem: "Têm formação em atendimento ao cliente para 10 funcionários?",
      estado: "em_tratamento",
    },
  ]);

  console.log("Dados de demonstração criados.");
}

/**
 * Histórico fictício dos últimos ~6 meses (marcações concluídas, algumas canceladas, propostas
 * aceites/recusadas e avaliações). Só corre se ainda não houver marcações com mais de 30 dias.
 */
async function seedHistorico(
  servicoIds: Record<SlugServico, { id: string; duracaoMin: number; preco: string; nome: string }>,
  consultores: string[],
  clientes: string[],
) {
  const [{ antigas } = { antigas: 0 }] = await db
    .select({ antigas: count() })
    .from(appointments)
    .where(lt(appointments.inicio, luanda(-30, "00:00")));
  if (antigas > 0) {
    console.log("Histórico já existe: mantido.");
    return;
  }

  const slugs = Object.keys(servicoIds) as SlugServico[];
  const novas: (typeof appointments.$inferInsert)[] = [];
  // Semanas 5 a 26 para trás; mais movimento nos meses recentes (tendência de crescimento).
  for (let semana = 26; semana >= 5; semana--) {
    const porSemana = semana > 18 ? 2 : semana > 10 ? 3 : 4;
    for (let i = 0; i < porSemana; i++) {
      const k = (semana + i) % consultores.length;
      const slug = slugs[(semana * 3 + i) % slugs.length] as SlugServico;
      const servico = servicoIds[slug];
      // Dias úteis diferentes por índice e horas fixas por consultor: nunca há sobreposição.
      const inicio = luanda(-semana * 7 + (i % 4), ["08:00", "10:00", "14:00"][k] as string);
      novas.push({
        consultantId: consultores[k] as string,
        clientId: clientes[(semana * 2 + i) % clientes.length] as string,
        serviceId: servico.id,
        inicio,
        fim: addMin(inicio, Math.min(servico.duracaoMin, 120)),
        modalidade: i % 3 === 0 ? "videoconferencia" : "presencial",
        estado: (semana + i) % 9 === 0 ? "cancelada" : "concluida",
        resumoAtendimento: "Atendimento registado (histórico de demonstração).",
      });
    }
  }
  const criadas = await db.insert(appointments).values(novas).onConflictDoNothing().returning({
    id: appointments.id,
    estado: appointments.estado,
    clientId: appointments.clientId,
    consultantId: appointments.consultantId,
    inicio: appointments.inicio,
  });

  const concluidas = criadas.filter((c) => c.estado === "concluida");
  await db
    .insert(feedback)
    .values(
      concluidas
        .filter((_, i) => i % 2 === 0)
        .map((c, i) => ({
          appointmentId: c.id,
          nota: [5, 4, 5, 3, 4, 5][i % 6] as number,
          comentario: i % 3 === 0 ? "Atendimento claro e pontual." : null,
        })),
    )
    .onConflictDoNothing();

  // Uma proposta por cada 3.ª reunião concluída; a maioria aceite (receita mensal no painel).
  let n = 0;
  for (const c of concluidas.filter((_, i) => i % 3 === 0)) {
    const slug = slugs[n % slugs.length] as SlugServico;
    const linhas = [
      {
        serviceId: servicoIds[slug].id,
        descricao: servicoIds[slug].nome,
        quantidade: 1 + (n % 2),
        precoUnitario: servicoIds[slug].preco,
        desconto: n % 4 === 0 ? "10" : "0",
      },
    ];
    const estado: EstadoProposta = n % 5 === 4 ? "recusada" : "aceite";
    const respondida = addMin(c.inicio, 60 * 24 * 3);
    await db.transaction(async (tx) => {
      const numero = await nextProposalNumber(tx, c.inicio);
      const [p] = await tx
        .insert(proposals)
        .values({
          numero,
          clientId: c.clientId,
          consultantId: c.consultantId,
          estado,
          total: fromCents(proposalTotalCents(linhas)),
          validade: new Intl.DateTimeFormat("en-CA", { timeZone: TIMEZONE }).format(addMin(c.inicio, 60 * 24 * 30)),
          criadoEm: addMin(c.inicio, 60 * 24),
          enviadaEm: addMin(c.inicio, 60 * 24),
          respondidaEm: respondida,
        })
        .returning({ id: proposals.id });
      if (p) await tx.insert(proposalItems).values(linhas.map((l) => ({ ...l, proposalId: p.id })));
    });
    n++;
  }
  console.log(`Histórico criado: ${criadas.length} marcações, ${n} propostas.`);
}

main()
  .then(async () => {
    console.log(`Concluído. Palavra-passe das contas de demonstração: ${DEMO_PASSWORD}`);
    await db.$client.end();
  })
  .catch(async (error: unknown) => {
    console.error("Erro no seed:", error);
    await db.$client.end();
    process.exit(1);
  });
