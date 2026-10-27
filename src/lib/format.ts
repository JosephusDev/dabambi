/**
 * Formatação para a interface: moeda (Kwanza) e datas no fuso de Luanda.
 * Na BD tudo é guardado em UTC (timestamptz); a conversão acontece só aqui.
 */

export const TIMEZONE = "Africa/Luanda";
export const LOCALE = "pt-AO";

const kwanzaFormatter = new Intl.NumberFormat(LOCALE, { style: "currency", currency: "AOA" });

/** Formata um valor em Kwanza. Aceita string (numeric da BD) ou number. */
export function formatKz(value: string | number): string {
  const n = typeof value === "string" ? Number(value) : value;
  return kwanzaFormatter.format(Number.isFinite(n) ? n : 0);
}

type DateInput = Date | string | number;
const toDate = (d: DateInput) => (d instanceof Date ? d : new Date(d));

const dateFmt = new Intl.DateTimeFormat(LOCALE, {
  timeZone: TIMEZONE,
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});
const timeFmt = new Intl.DateTimeFormat(LOCALE, {
  timeZone: TIMEZONE,
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});
const longDateFmt = new Intl.DateTimeFormat(LOCALE, {
  timeZone: TIMEZONE,
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

/** 22/10/2026 */
export function formatDate(d: DateInput): string {
  return dateFmt.format(toDate(d));
}

/** 14:30 */
export function formatTime(d: DateInput): string {
  return timeFmt.format(toDate(d));
}

/** 22/10/2026 14:30 */
export function formatDateTime(d: DateInput): string {
  return `${formatDate(d)} ${formatTime(d)}`;
}

/** quinta-feira, 22 de outubro de 2026 */
export function formatLongDate(d: DateInput): string {
  return longDateFmt.format(toDate(d));
}

/** Iniciais para avatares: "Teresa Mbala" → "TM". */
export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? "") : "";
  return (first + last).toUpperCase();
}

const kwanzaInteiro = new Intl.NumberFormat(LOCALE, { style: "currency", currency: "AOA", maximumFractionDigits: 0 });

/** Kwanza sem cêntimos, para indicadores de destaque (cabe em cartões estreitos). */
export function formatKzInteiro(value: string | number): string {
  const n = typeof value === "string" ? Number(value) : value;
  return kwanzaInteiro.format(Number.isFinite(n) ? Math.round(n) : 0);
}
