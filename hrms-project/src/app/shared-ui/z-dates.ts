/**
 * v1.70.6 – dates of the user's own calendar day.
 * `new Date().toISOString().slice(0, 10)` gives the UTC day: in the UAE (UTC+4) that is yesterday until 04:00, and a date picked
 * as local midnight turns into the day before. These helpers read the local year, month and day instead.
 */
const pad = (n: number): string => String(n).padStart(2, '0');

/** yyyy-mm-dd of the given date (default: now) in the user's local calendar. */
export function zLocalIso(d: Date = new Date()): string {
  if (!(d instanceof Date) || isNaN(d.getTime())) { return ''; }
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** yyyy-mm of the given date (default: now) in the user's local calendar. */
export function zLocalMonth(d: Date = new Date()): string {
  if (!(d instanceof Date) || isNaN(d.getTime())) { return ''; }
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}

/** yyyy-mm-dd n days from today (negative = before) in the user's local calendar. */
export function zLocalIsoPlus(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return zLocalIso(d);
}
