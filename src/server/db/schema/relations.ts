/**
 * Relações para a API relacional do Drizzle (`db.query.*.findMany({ with: … })`).
 * Não criam nada na BD: as chaves estrangeiras estão definidas nas tabelas.
 */
import { relations } from "drizzle-orm";
import { appointments, feedback } from "./appointments";
import { account, session, user } from "./auth";
import { documents } from "./documents";
import { conversations, messages, notifications } from "./messaging";
import { availabilities, clients, consultants } from "./people";
import { proposalItems, proposals } from "./proposals";
import { serviceRequestEvents, serviceRequests } from "./requests";
import { services } from "./services";

export const userRelations = relations(user, ({ one, many }) => ({
  client: one(clients, { fields: [user.id], references: [clients.userId] }),
  consultant: one(consultants, { fields: [user.id], references: [consultants.userId] }),
  sessions: many(session),
  accounts: many(account),
  notifications: many(notifications),
}));

export const sessionRelations = relations(session, ({ one }) => ({
  user: one(user, { fields: [session.userId], references: [user.id] }),
}));

export const accountRelations = relations(account, ({ one }) => ({
  user: one(user, { fields: [account.userId], references: [user.id] }),
}));

export const clientsRelations = relations(clients, ({ one, many }) => ({
  user: one(user, { fields: [clients.userId], references: [user.id] }),
  appointments: many(appointments),
  documents: many(documents),
  proposals: many(proposals),
  requests: many(serviceRequests),
  conversations: many(conversations),
}));

export const consultantsRelations = relations(consultants, ({ one, many }) => ({
  user: one(user, { fields: [consultants.userId], references: [user.id] }),
  availabilities: many(availabilities),
  appointments: many(appointments),
  proposals: many(proposals),
}));

export const availabilitiesRelations = relations(availabilities, ({ one }) => ({
  consultant: one(consultants, { fields: [availabilities.consultantId], references: [consultants.id] }),
}));

export const servicesRelations = relations(services, ({ many }) => ({
  appointments: many(appointments),
  proposalItems: many(proposalItems),
}));

export const appointmentsRelations = relations(appointments, ({ one }) => ({
  client: one(clients, { fields: [appointments.clientId], references: [clients.id] }),
  consultant: one(consultants, { fields: [appointments.consultantId], references: [consultants.id] }),
  service: one(services, { fields: [appointments.serviceId], references: [services.id] }),
  feedback: one(feedback, { fields: [appointments.id], references: [feedback.appointmentId] }),
}));

export const feedbackRelations = relations(feedback, ({ one }) => ({
  appointment: one(appointments, { fields: [feedback.appointmentId], references: [appointments.id] }),
}));

export const serviceRequestsRelations = relations(serviceRequests, ({ one, many }) => ({
  client: one(clients, { fields: [serviceRequests.clientId], references: [clients.id] }),
  service: one(services, { fields: [serviceRequests.serviceId], references: [services.id] }),
  consultant: one(consultants, { fields: [serviceRequests.consultantId], references: [consultants.id] }),
  events: many(serviceRequestEvents),
  documents: many(documents),
  proposals: many(proposals),
}));

export const serviceRequestEventsRelations = relations(serviceRequestEvents, ({ one }) => ({
  request: one(serviceRequests, { fields: [serviceRequestEvents.requestId], references: [serviceRequests.id] }),
  autor: one(user, { fields: [serviceRequestEvents.autorId], references: [user.id] }),
}));

export const documentsRelations = relations(documents, ({ one }) => ({
  client: one(clients, { fields: [documents.clientId], references: [clients.id] }),
  request: one(serviceRequests, { fields: [documents.requestId], references: [serviceRequests.id] }),
  uploader: one(user, { fields: [documents.uploadedBy], references: [user.id] }),
}));

export const proposalsRelations = relations(proposals, ({ one, many }) => ({
  client: one(clients, { fields: [proposals.clientId], references: [clients.id] }),
  consultant: one(consultants, { fields: [proposals.consultantId], references: [consultants.id] }),
  request: one(serviceRequests, { fields: [proposals.requestId], references: [serviceRequests.id] }),
  items: many(proposalItems),
}));

export const proposalItemsRelations = relations(proposalItems, ({ one }) => ({
  proposal: one(proposals, { fields: [proposalItems.proposalId], references: [proposals.id] }),
  service: one(services, { fields: [proposalItems.serviceId], references: [services.id] }),
}));

export const conversationsRelations = relations(conversations, ({ one, many }) => ({
  client: one(clients, { fields: [conversations.clientId], references: [clients.id] }),
  consultant: one(consultants, { fields: [conversations.consultantId], references: [consultants.id] }),
  messages: many(messages),
}));

export const messagesRelations = relations(messages, ({ one }) => ({
  conversation: one(conversations, { fields: [messages.conversationId], references: [conversations.id] }),
  sender: one(user, { fields: [messages.senderId], references: [user.id] }),
}));

export const notificationsRelations = relations(notifications, ({ one }) => ({
  user: one(user, { fields: [notifications.userId], references: [user.id] }),
}));

// `contactRequests` não tem relações: os pedidos vêm de visitantes anónimos.
