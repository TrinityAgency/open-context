import type { CalendarSpan, Field, Query, Scalar, Sort } from '../admin-types';
import type { Address } from '../frame';

/* ── An address as text ─────────────────────────────────────────────────────────────────────────────────────────── */

/** "/admin/orders?tab=open" → its path and its query. */
export function parseHref(href: string): Address {
  const [plain = ''] = href.split('#');
  const cut = plain.indexOf('?');
  const path = cut < 0 ? plain : plain.slice(0, cut);
  return { path, query: Object.fromEntries(new URLSearchParams(cut < 0 ? '' : plain.slice(cut))) };
}

export function toHref({ path, query }: Address): string {
  const search = new URLSearchParams(Object.entries(query)).toString().replaceAll('%2C', ',');
  return search ? `${path}?${search}` : path;
}

/** A changed filter shows other rows, so the list starts again at page 1 unless the page itself is what changes. */
export function patchQuery(query: Address['query'], patch: Readonly<Record<string, string | null>>): Address['query'] {
  const changes = 'page' in patch ? patch : { page: null, ...patch };
  return Object.fromEntries(Object.entries({ ...query, ...changes }).filter((pair): pair is [string, string] => Boolean(pair[1])));
}

/** The query as a server framework gives it, where a key may stand more than once. */
export function queryOf(params: Readonly<Record<string, string | readonly string[] | undefined>>): Address['query'] {
  const query: Address['query'] = {};
  for (const [key, value] of Object.entries(params)) {
    const text = typeof value === 'string' ? value : key.startsWith('f.') ? value?.join(',') : value?.[0];
    if (text) query[key] = text;
  }
  return query;
}

/* ── The path ───────────────────────────────────────────────────────────────────────────────────────────────────── */

/** "/admin/" and "admin" → "/admin"; the root → "". */
export const cleanBase = (base: string): string => base.split('/').filter(Boolean).map((part) => `/${part}`).join('');

/** The decoded parts of a path under the base, or null when it lies elsewhere or its escapes are broken. */
export function segmentsInside(base: string, path: string): string[] | null {
  if (path !== base && !path.startsWith(`${base}/`)) return null;
  try {
    return path.slice(base.length).split('/').filter(Boolean).map((part) => decodeURIComponent(part));
  } catch {
    return null;
  }
}

/* ── What a list keeps in the query. Anyone can type an address, so only what the fields allow gets through. ────── */

const MAX_SIZE = 100;

function whole(text: string | undefined, max: number): number | null {
  if (!text || !/^\d{1,7}$/.test(text)) return null;
  const n = Number(text);
  return n >= 1 && n <= max ? n : null;
}

export function readSearch(query: Address['query']): string | undefined {
  return query.q?.trim().slice(0, 200) || undefined;
}

function readSort(text: string | undefined, fields: ReadonlyMap<string, Field>): Sort | null {
  if (!text) return null;
  const down = text.startsWith('-');
  const key = down ? text.slice(1) : text;
  return fields.get(key)?.sortable ? { key, dir: down ? 'desc' : 'asc' } : null;
}

export function readWhere(query: Address['query'], fields: ReadonlyMap<string, Field>): Record<string, Scalar[]> {
  const where: Record<string, Scalar[]> = {};
  for (const [name, text] of Object.entries(query)) {
    const field = name.startsWith('f.') ? fields.get(name.slice(2)) : undefined;
    if (!field?.filterable) continue;
    const words = text.split(',');
    const values: Scalar[] = field.kind === 'boolean'
      ? [true, false].filter((value) => words.includes(String(value)))
      : (field.options ?? []).map((option) => option.value).filter((value) => words.includes(value));
    if (values.length > 0) where[field.key] = values;
  }
  return where;
}

export function readPage(query: Address['query'], size: number): { page: number; size: number } {
  return { page: whole(query.page, 1_000_000) ?? 1, size: whole(query.size, MAX_SIZE) ?? size };
}

/** A list's whole query. What is absent or not allowed falls back to the page's own sort and size. */
export function readList(query: Address['query'], fields: ReadonlyMap<string, Field>, page: { sort?: Sort; size?: number }): Query {
  const search = readSearch(query);
  const where = readWhere(query, fields);
  const sort = readSort(query.sort, fields) ?? page.sort;
  return {
    ...(search && { search }),
    ...(Object.keys(where).length > 0 && { where }),
    ...(sort && { sort }),
    ...readPage(query, page.size ?? 25),
  };
}

/**
 * The years a calendar opens. Anybody can type an address, and at the far ends of what a Date can hold a month never ends: one
 * such link would keep the server busy until it falls over.
 */
const isYear = (text: string): boolean => text >= '1900' && text <= '2199';

export function readMonth(query: Address['query'], fallback: string): string {
  const text = query.month ?? '';
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(text) && isYear(text.slice(0, 4)) ? text : fallback;
}

const SPANS: readonly CalendarSpan[] = ['month', 'week', 'day'];

/** The span a calendar shows: the one in the address when the page offers it, else the first it offers; a month alone when it names none. */
export function readSpan(query: Address['query'], offered: readonly CalendarSpan[] | undefined): CalendarSpan {
  const first = offered?.[0] ?? 'month';
  const asked = SPANS.find((span) => span === query.span);
  return asked && (offered ?? ['month']).includes(asked) ? asked : first;
}

/** A day that exists, "2026-06-15"; anything else (a day of February that is not, a month 13, a time) falls back. */
export function readDay(query: Address['query'], fallback: string): string {
  const text = query.day ?? '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text) || !isYear(text.slice(0, 4))) return fallback;
  const [year = 0, month = 0, day = 0] = text.split('-').map(Number);
  const real = new Date(Date.UTC(year, month - 1, day));
  return real.getUTCFullYear() === year && real.getUTCMonth() === month - 1 && real.getUTCDate() === day ? text : fallback;
}
