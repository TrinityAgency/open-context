/**
 * Rows in memory, behind the same five functions your own data will answer (admin-types.ts, `Source`).
 * For samples, tests and a first look; a restart forgets every change. Every admin-* module carries this file.
 */
import { staleRecord, type Query, type Row, type Scalar, type Source, type Value } from './admin-types';

const words = (value: Value | undefined): string =>
  value === null || value === undefined
    ? ''
    : typeof value === 'object'
      ? Object.values(value as Record<string, Value>).map(words).join(' ')
      : String(value);

function matches(row: Row, where: Query['where']): boolean {
  return Object.entries(where ?? {}).every(([key, allowed]) => {
    if (allowed.length === 0) return true;
    const value = row[key];
    return Array.isArray(value) ? value.some((v) => allowed.includes(v as Scalar)) : allowed.includes(value as Scalar);
  });
}

function compare(a: Value | undefined, b: Value | undefined): number {
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  return words(a).localeCompare(words(b), 'en', { numeric: true });
}

/** Filter, search, sort and cut a list the way a `Source` must. */
export function pickRows<T extends Row>(rows: readonly T[], query: Query, searchKeys: readonly string[]): { rows: T[]; total: number } {
  const terms = (query.search ?? '').toLowerCase().split(/\s+/).filter(Boolean);
  const found = rows.filter((row) => {
    if (!matches(row, query.where)) return false;
    if (query.between) {
      const day = words(row[query.between.key]).slice(0, 10);
      if (day < query.between.from || day > query.between.to) return false;
    }
    const text = searchKeys.map((key) => words(row[key])).join(' ').toLowerCase();
    return terms.every((term) => text.includes(term));
  });
  if (query.sort) {
    const { key, dir } = query.sort;
    found.sort((a, b) => (dir === 'asc' ? 1 : -1) * compare(a[key], b[key]) || compare(a.id, b.id));
  }
  const size = query.size ?? found.length;
  const start = ((query.page ?? 1) - 1) * size;
  return { rows: found.slice(start, start + size), total: found.length };
}

const DATE = /^\d{4}-\d{2}-\d{2}(T[\d:.]+Z)?$/;

function moved(value: Value, days: number): Value {
  if (typeof value === 'string') {
    if (!DATE.test(value)) return value;
    const at = new Date(Date.parse(value) + days * 86_400_000).toISOString();
    return value.length === 10 ? at.slice(0, 10) : at;
  }
  if (value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map((one: Value) => moved(one, days));
  return Object.fromEntries(Object.entries(value).map(([key, one]) => [key, moved(one, days)]));
}

/** The same rows with every date moved by whole days, so that samples written for one day look fresh on another. */
export function moveDates<T extends Row>(rows: readonly T[], from: string, to: string): T[] {
  const day = (iso: string): number => Math.floor(Date.parse(iso) / 86_400_000);
  const days = day(to) - day(from);
  return days === 0 ? [...rows] : rows.map((row) => moved(row, days) as T);
}

export function sampleSource(seed: readonly Row[], options: { searchKeys: readonly string[]; idPrefix: string }): Source {
  let rows: Row[] = seed.map((row) => ({ ...row }));
  let next = seed.length + 1;
  const at = (id: string): number => {
    const index = rows.findIndex((row) => row.id === id);
    if (index < 0) throw new Error(`No record ${id}`);
    return index;
  };
  return {
    async list(query) {
      return pickRows(rows, query, options.searchKeys);
    },
    async get(id) {
      return rows.find((row) => row.id === id) ?? null;
    },
    async create(values) {
      while (rows.some((row) => row.id === `${options.idPrefix}${next}`)) next += 1;
      const row: Row = { ...values, id: `${options.idPrefix}${next}` };
      next += 1;
      rows = [row, ...rows];
      return row;
    },
    async update(id, patch, seen) {
      const index = at(id);
      if (seen && JSON.stringify(seen) !== JSON.stringify(rows[index])) throw staleRecord(id);
      const row: Row = { ...rows[index], ...patch, id };
      rows = rows.map((old, i) => (i === index ? row : old));
      return row;
    },
    async remove(id) {
      at(id);
      rows = rows.filter((row) => row.id !== id);
    },
  };
}
