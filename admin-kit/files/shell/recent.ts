import type { IconName } from '../admin-types';
import { keep, recall } from './keep';

/** A page someone was on: the palette offers it before anything is typed. */
export type Recent = { href: string; title: string; note: string; icon: IconName };

const MOST = 6;
// Held here as well: the browser's memory may be closed to us, and reading it on every render would be waste.
const held = new Map<string, readonly Recent[]>();

const isRecent = (entry: unknown): entry is Recent =>
  typeof entry === 'object' && entry !== null && typeof (entry as Recent).href === 'string' && typeof (entry as Recent).title === 'string' && typeof (entry as Recent).icon === 'string';

/** One list per person and admin: two people on one device do not see each other's pages. */
const keyOf = (base: string, userId: string) => `admin-recent:${base}:${userId}`;

export function recentPages(base: string, userId: string): readonly Recent[] {
  const key = keyOf(base, userId);
  const known = held.get(key);
  if (known) return known;
  let read: readonly Recent[] = [];
  try {
    const kept: unknown = JSON.parse(recall(key) ?? '[]');
    read = Array.isArray(kept) ? kept.filter(isRecent) : [];
  } catch {
    // Not ours, or cut short: start again.
  }
  held.set(key, read);
  return read;
}

export function rememberPage(base: string, userId: string, page: Recent): void {
  const next = [page, ...recentPages(base, userId).filter((old) => old.href !== page.href)].slice(0, MOST);
  const key = keyOf(base, userId);
  held.set(key, next);
  keep(key, JSON.stringify(next));
}
