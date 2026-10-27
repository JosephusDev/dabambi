/**
 * Datas "de calendário" no fuso de Luanda.
 *
 * Convenção: um dia é representado como texto "AAAA-MM-DD" (dia civil em Luanda) e uma hora
 * como "HH:MM". Só se converte para `Date` (instante UTC) no momento de comparar ou gravar.
 * Porquê: evita o erro clássico de o servidor (em UTC, na Vercel) "mudar de dia" às 23:00 de Luanda.
 */
import { TZDate } from "@date-fns/tz";
import { TIMEZONE } from "./format";

export const DIA_REGEX = /^\d{4}-\d{2}-\d{2}$/;
export const HORA_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

/** "2026-10-27" + "09:30" (hora de Luanda) → instante absoluto. */
export function luandaToDate(dia: string, hora: string): Date {
  const [y = 0, m = 1, d = 1] = dia.split("-").map(Number);
  const [h = 0, mi = 0] = hora.split(":").map(Number);
  return new Date(new TZDate(y, m - 1, d, h, mi, 0, TIMEZONE).getTime());
}

const diaFmt = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIMEZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const horaFmt = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIMEZONE,
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

/** Instante → dia civil em Luanda ("AAAA-MM-DD"). */
export function toLuandaDay(date: Date): string {
  return diaFmt.format(date);
}

/** Instante → hora em Luanda ("HH:MM"). */
export function toLuandaTime(date: Date): string {
  return horaFmt.format(date);
}

export function todayInLuanda(now: Date = new Date()): string {
  return toLuandaDay(now);
}

/** Dia da semana de um dia civil (0 = domingo … 6 = sábado), independente do fuso do servidor. */
export function weekdayOf(dia: string): number {
  return new Date(`${dia}T12:00:00Z`).getUTCDay();
}

export function addDays(dia: string, n: number): string {
  const d = new Date(`${dia}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** A coluna `time` do PostgreSQL devolve "HH:MM:SS"; a interface usa "HH:MM". */
export function trimSeconds(hora: string): string {
  return hora.slice(0, 5);
}

/** "08:30" → 510 minutos desde a meia-noite. */
export function minutesOf(hora: string): number {
  const [h = 0, m = 0] = hora.split(":").map(Number);
  return h * 60 + m;
}

export const DIAS_SEMANA = [
  "Domingo",
  "Segunda-feira",
  "Terça-feira",
  "Quarta-feira",
  "Quinta-feira",
  "Sexta-feira",
  "Sábado",
] as const;
