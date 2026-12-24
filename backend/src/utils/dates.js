// Clinic dates are in India Standard Time (UTC+05:30, no daylight saving).
// The server itself may run in UTC (Render, EC2), so "today" must be computed in IST.

const IST_OFFSET_MS = 330 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** "YYYY-MM-DD" for the IST calendar day containing `date`. */
export const istDateString = (date = new Date()) => new Date(date.getTime() + IST_OFFSET_MS).toISOString().slice(0, 10);

/** The UTC instant of IST midnight for a "YYYY-MM-DD" string (or a Date). */
export function istMidnight(value) {
  const ymd = value instanceof Date ? istDateString(value) : String(value).slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return null;
  const utc = Date.parse(`${ymd}T00:00:00.000Z`);
  // Reject dates that JavaScript would silently roll over (e.g. 2026-02-30 → 2 March).
  if (Number.isNaN(utc) || new Date(utc).toISOString().slice(0, 10) !== ymd) return null;
  return new Date(utc - IST_OFFSET_MS);
}

/** { start, end } covering one IST day; `end` is exclusive. */
export function istDayRange(value = new Date()) {
  const start = istMidnight(value);
  return { start, end: new Date(start.getTime() + DAY_MS) };
}

export const addDays = (date, days) => new Date(date.getTime() + days * DAY_MS);

/** True for a valid "YYYY-MM-DD" string. */
export const isDateOnly = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && istMidnight(v) !== null;
