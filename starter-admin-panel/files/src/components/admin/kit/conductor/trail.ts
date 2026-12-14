import type { Query, TrailEntry } from '../admin-types';
import { pickRows } from '../sample-source';
import type { TrailStore } from './conduct';

const KEPT = 1000;
const SEARCHED = ['userName', 'moduleTitle', 'actionLabel', 'summary', 'targets'];

/** The trail in memory, newest first, the last thousand lines. A restart forgets it: pass your own store to keep it. */
export function memoryTrail(start: readonly TrailEntry[] = []): TrailStore {
  let entries: TrailEntry[] = [...start].sort((a, b) => b.at.localeCompare(a.at));
  return {
    async add(entry) {
      entries = [entry, ...entries].slice(0, KEPT);
    },
    // Two lines of the same moment have no order of their own, so "newest first" is the order they were written in.
    async list(query) {
      const newestFirst = query.sort?.key === 'at' && query.sort.dir === 'desc';
      return pickRows(entries, newestFirst ? { ...query, sort: undefined } : query, SEARCHED);
    },
  };
}

/**
 * The lines of these modules, or of all for null. The store is asked for just them, and what it answers is looked through
 * again: a store that ignores `where` must not show anybody more than they may see.
 */
export async function readTrail(store: TrailStore, query: Query, modules: readonly string[] | null): Promise<{ rows: readonly TrailEntry[]; total: number }> {
  const asked = query.where?.module?.map(String);
  const wanted = asked?.length ? (modules ?? asked).filter((id) => asked.includes(id)) : modules;
  if (!wanted) return store.list(query);
  if (wanted.length === 0) return { rows: [], total: 0 };
  const { rows, total } = await store.list({ ...query, where: { ...query.where, module: wanted } });
  const kept = rows.filter((entry) => wanted.includes(entry.module));
  // Such a store also counts what it should not have: say no more than what is there.
  return { rows: kept, total: kept.length === rows.length ? total : ((query.page ?? 1) - 1) * (query.size ?? 0) + kept.length };
}

/** Enough to tell lines apart; no secret. `crypto.randomUUID` is missing on a plain http page. */
export const entryId = (): string => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
