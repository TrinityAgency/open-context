/** The date formats a booking engine may ask for; native date inputs always give `YYYY-MM-DD`. */
export type StaySearchDateFormat = 'YYYY-MM-DD' | 'DD/MM/YYYY' | 'MM/DD/YYYY' | 'DD.MM.YYYY';

/** What `checkStay` found: `ok`, or the first problem. */
export type StayCheck = 'ok' | 'missing' | 'arrival-past' | 'departure-not-after';

const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;

/** The year, month and day of an ISO date, or null when it is no calendar date (`2027-02-30`, `5.3.2027`, ''). */
function parts(iso: string): [string, string, string] | null {
  const m = ISO.exec(iso);
  if (!m) return null;
  const [, y, mo, d] = m as unknown as [string, string, string, string];
  const date = new Date(Date.UTC(Number(y), Number(mo) - 1, Number(d)));
  const real = date.getUTCFullYear() === Number(y) && date.getUTCMonth() === Number(mo) - 1 && date.getUTCDate() === Number(d);
  return real ? [y, mo, d] : null;
}

/** Writes an ISO date (`2027-03-05`) in an engine's format (`DD.MM.YYYY` → `05.03.2027`); throws on anything else. */
export function formatStayDate(iso: string, format: StaySearchDateFormat): string {
  const p = parts(iso);
  if (!p) throw new RangeError(`section-stay-search: "${iso}" is not an ISO date (YYYY-MM-DD)`);
  const [y, m, d] = p;
  switch (format) {
    case 'DD.MM.YYYY':
      return `${d}.${m}.${y}`;
    case 'DD/MM/YYYY':
      return `${d}/${m}/${y}`;
    case 'MM/DD/YYYY':
      return `${m}/${d}/${y}`;
    default:
      return `${y}-${m}-${d}`;
  }
}

/**
 * Splits a form's action into the address it is sent to and its query's parameters, in their order. A browser drops
 * the action's own query when it submits a GET form, so the form sends these as hidden inputs instead. Throws unless
 * the action is an absolute https URL.
 */
export function splitAction(action: string): { url: string; params: [string, string][] } {
  let u: URL;
  try {
    u = new URL(action);
  } catch {
    throw new TypeError(`section-stay-search: the action must be an absolute https URL, not "${action}"`);
  }
  if (u.protocol !== 'https:') {
    throw new TypeError(`section-stay-search: the action must be an absolute https URL, not "${action}"`);
  }
  return { url: `${u.origin}${u.pathname}${u.hash}`, params: [...u.searchParams] };
}

/**
 * Checks a stay given as ISO dates against today's (on the guest's own clock): both dates there, the arrival today or
 * later, the departure at least one day after it. Returns the first problem, or `ok`.
 */
export function checkStay(arrival: string, departure: string, today: string): StayCheck {
  if (!parts(arrival) || !parts(departure)) return 'missing';
  if (arrival < today) return 'arrival-past';
  if (departure <= arrival) return 'departure-not-after';
  return 'ok';
}

/**
 * A moment's calendar day as `YYYY-MM-DD`: in `timeZone` (an IANA name such as the hotel's, `Europe/Berlin`) when
 * given, else on the clock it was read from (the guest's local time). Throws `RangeError` for a time zone that is none.
 */
export function localIsoDate(date: Date, timeZone?: string): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  if (!timeZone) return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  const parts = new Intl.DateTimeFormat('en-US', { timeZone, year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(date);
  const part = (type: 'year' | 'month' | 'day') => Number(parts.find((p) => p.type === type)?.value);
  return `${part('year')}-${pad(part('month'))}-${pad(part('day'))}`;
}

/** Throws unless `timeZone` is a time zone the runtime knows (an IANA name), naming it. */
export function assertTimeZone(timeZone: string): void {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone });
  } catch {
    throw new RangeError(`section-stay-search: "${timeZone}" is not a time zone (an IANA name such as Europe/Berlin)`);
  }
}
