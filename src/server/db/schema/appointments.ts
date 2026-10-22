/**
 * Marcações (reuniões) e feedback.
 *
 * A protecção contra sobreposição NÃO está aqui: é uma EXCLUSION CONSTRAINT (btree_gist)
 * criada numa migration SQL personalizada (drizzle/0001_*.sql), porque o Drizzle não a
 * consegue exprimir. Assim a garantia fica na BD, mesmo com pedidos concorrentes.
 */
import { sql } from "drizzle-orm";
import { check, index, pgTable, smallint, text, uuid } from "drizzle-orm/pg-core";
import { timestamps, tz } from "./columns";
import { estadoMarcacaoEnum, modalidadeEnum } from "./enums";
import { clients, consultants } from "./people";
import { services } from "./services";

export const appointments = pgTable(
  "appointments",
  {
    id: uuid().primaryKey().defaultRandom(),
    clientId: uuid()
      .notNull()
      .references(() => clients.id, { onDelete: "cascade" }),
    consultantId: uuid()
      .notNull()
      .references(() => consultants.id, { onDelete: "restrict" }),
    serviceId: uuid()
      .notNull()
      .references(() => services.id, { onDelete: "restrict" }),
    inicio: tz().notNull(),
    fim: tz().notNull(),
    modalidade: modalidadeEnum().notNull(),
    linkVideo: text(),
    estado: estadoMarcacaoEnum().notNull().default("pendente"),
    observacoes: text(),
    /** Registo do atendimento feito pelo consultor. */
    resumoAtendimento: text(),
    /** Preenchido pelo cron: garante que o lembrete só é enviado uma vez (idempotência). */
    lembreteEnviadoEm: tz(),
    ...timestamps,
  },
  (t) => [
    index("appointments_consultant_inicio_idx").on(t.consultantId, t.inicio),
    index("appointments_client_inicio_idx").on(t.clientId, t.inicio),
    index("appointments_estado_inicio_idx").on(t.estado, t.inicio),
    check("appointments_intervalo_chk", sql`${t.fim} > ${t.inicio}`),
  ],
);

/** Avaliação de uma marcação concluída (no máximo uma por marcação). */
export const feedback = pgTable(
  "feedback",
  {
    id: uuid().primaryKey().defaultRandom(),
    appointmentId: uuid()
      .notNull()
      .unique()
      .references(() => appointments.id, { onDelete: "cascade" }),
    nota: smallint().notNull(),
    comentario: text(),
    criadoEm: tz().notNull().defaultNow(),
  },
  (t) => [check("feedback_nota_chk", sql`${t.nota} BETWEEN 1 AND 5`)],
);
