/**
 * Pedidos de serviço e respectivo histórico de estados (linha temporal do RF14).
 */
import { index, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { user } from "./auth";
import { timestamps, tz } from "./columns";
import { estadoPedidoEnum } from "./enums";
import { clients, consultants } from "./people";
import { services } from "./services";

export const serviceRequests = pgTable(
  "service_requests",
  {
    id: uuid().primaryKey().defaultRandom(),
    clientId: uuid()
      .notNull()
      .references(() => clients.id, { onDelete: "cascade" }),
    serviceId: uuid().references(() => services.id, { onDelete: "set null" }),
    /** Consultor responsável (opcional até ser atribuído). */
    consultantId: uuid().references(() => consultants.id, { onDelete: "set null" }),
    titulo: text().notNull(),
    descricao: text(),
    estado: estadoPedidoEnum().notNull().default("recebido"),
    ...timestamps,
  },
  (t) => [index("service_requests_client_estado_idx").on(t.clientId, t.estado)],
);

/** Cada mudança de estado gera um evento — nunca se apaga histórico. */
export const serviceRequestEvents = pgTable(
  "service_request_events",
  {
    id: uuid().primaryKey().defaultRandom(),
    requestId: uuid()
      .notNull()
      .references(() => serviceRequests.id, { onDelete: "cascade" }),
    estadoAnterior: estadoPedidoEnum(),
    estadoNovo: estadoPedidoEnum().notNull(),
    nota: text(),
    autorId: text().references(() => user.id, { onDelete: "set null" }),
    criadoEm: tz().notNull().defaultNow(),
  },
  (t) => [index("service_request_events_request_idx").on(t.requestId, t.criadoEm)],
);
