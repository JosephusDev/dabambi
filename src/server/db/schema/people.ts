/**
 * Clientes, consultores e disponibilidade semanal.
 */
import { sql } from "drizzle-orm";
import { boolean, check, index, integer, pgTable, smallint, text, time, uuid } from "drizzle-orm/pg-core";
import { user } from "./auth";
import { timestamps, tz } from "./columns";
import { tipoClienteEnum } from "./enums";

/** Ficha do cliente (1:1 com `user`). Nome, e-mail e telefone ficam no `user`. */
export const clients = pgTable(
  "clients",
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: text()
      .notNull()
      .unique()
      .references(() => user.id, { onDelete: "cascade" }),
    tipo: tipoClienteEnum().notNull().default("particular"),
    nomeEmpresa: text(),
    nif: text().unique(),
    endereco: text(),
    provincia: text().default("Uíge"),
    /** Lei n.º 22/11: data/hora em que o titular deu consentimento ao tratamento dos dados. */
    consentimentoEm: tz().notNull(),
    ...timestamps,
  },
  (t) => [index("clients_nome_empresa_idx").on(t.nomeEmpresa)],
);

/** Perfil profissional do consultor (1:1 com `user`). */
export const consultants = pgTable("consultants", {
  id: uuid().primaryKey().defaultRandom(),
  userId: text()
    .notNull()
    .unique()
    .references(() => user.id, { onDelete: "cascade" }),
  especialidade: text().notNull(),
  bio: text(),
  /** Fotografia (id na tabela media). */
  fotoKey: text(),
  /** Aparece na página pública "Equipa". */
  mostrarNoSite: boolean().notNull().default(true),
  /** Ordem na página "Equipa" (menor primeiro). */
  ordem: integer().notNull().default(0),
  ...timestamps,
});

/**
 * Disponibilidade semanal recorrente do consultor.
 * As horas são locais de Luanda (UTC+1 fixo, Angola não usa horário de verão).
 */
export const availabilities = pgTable(
  "availabilities",
  {
    id: uuid().primaryKey().defaultRandom(),
    consultantId: uuid()
      .notNull()
      .references(() => consultants.id, { onDelete: "cascade" }),
    /** 0 = domingo … 6 = sábado (igual a Date.getDay()). */
    diaSemana: smallint().notNull(),
    horaInicio: time().notNull(),
    horaFim: time().notNull(),
  },
  (t) => [
    index("availabilities_consultant_dia_idx").on(t.consultantId, t.diaSemana),
    check("availabilities_dia_chk", sql`${t.diaSemana} BETWEEN 0 AND 6`),
    check("availabilities_intervalo_chk", sql`${t.horaFim} > ${t.horaInicio}`),
  ],
);
