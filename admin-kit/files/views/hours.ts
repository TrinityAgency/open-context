/**
 * The hours of a day, with no React in it: where an appointment stands in a day's grid, side by side with the ones it
 * overlaps, in the admin's time zone. An entry is `{ start, end }` as ISO moments; a bare date ("2026-06-15") is a whole day
 * and has no place in an hour grid. Positions are minutes below the top of the grid, read off the clock of the zone. So ten
 * o'clock stands at ten in every column of a week, also on the two days a year that have 23 or 25 hours.
 */
import type { Option } from '../admin-types';
import { addDays } from './month';

const MIN = 60_000;

export type Timed = { start: string; end?: string | null; before?: number; after?: number };
export type Range = { from: number; to: number };
export type Block<T> = {
  entry: T;
  /** Minutes below the top of the grid, and how many it lasts (at least `least`). */
  top: number;
  height: number;
  /** The time blocked before and after, as far as it lies inside the grid. */
  marginTop: number;
  marginBottom: number;
  /** Which of `lanes` side-by-side columns it stands in. */
  lane: number;
  lanes: number;
  /** It began before this day, or goes on after it. */
  before: boolean;
  after: boolean;
};

/* ── The clock of a zone ────────────────────────────────────────────────────────────────────────────────────────── */

const clocks = new Map<string, Intl.DateTimeFormat>();
function clock(timeZone: string): Intl.DateTimeFormat {
  let found = clocks.get(timeZone);
  if (!found) {
    found = new Intl.DateTimeFormat('en-US', { timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
    clocks.set(timeZone, found);
  }
  return found;
}

function readClock(ms: number, timeZone: string): { day: string; minute: number } {
  const part: Record<string, number> = {};
  for (const { type, value } of clock(timeZone).formatToParts(new Date(ms))) if (type !== 'literal') part[type] = Number(value);
  const [y = 0, mo = 1, d = 1, h = 0, mi = 0] = [part.year, part.month, part.day, part.hour, part.minute];
  const day = `${String(y).padStart(4, '0')}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  return { day, minute: h * 60 + mi };
}

/** The calendar day a moment falls on in the zone. */
export const zoneDay = (ms: number, timeZone: string): string => readClock(ms, timeZone).day;

/** The minutes after midnight that the clock of the zone shows at a moment. */
export const zoneMinute = (ms: number, timeZone: string): number => readClock(ms, timeZone).minute;

/* ── What is drawn of a day ─────────────────────────────────────────────────────────────────────────────────────── */

type Moment = { s: number; e: number };

/** An entry with a time of day as milliseconds; null for a whole day or a value that is no date. */
function momentOf({ start, end }: Timed): Moment | null {
  if (start.length <= 10) return null;
  const s = Date.parse(start);
  if (Number.isNaN(s)) return null;
  const e = end ? Date.parse(end) : s;
  return { s, e: e > s ? e : s };
}

const DAY = 1440;

/**
 * The part of an entry that lies on a day of the zone, in minutes after midnight on its clock; null when it lies on others. By
 * days, not by moments, because there are zones in which midnight itself is skipped. The last moment of an entry is the one
 * before its end: what ends at midnight is not on the next day. Where the clock was put back meanwhile and the end would stand
 * at or above the start, the entry is drawn as long as it lasts.
 */
function partOf(entry: Timed, day: string, timeZone: string): { s: number; e: number; before: boolean; after: boolean } | null {
  const at = momentOf(entry);
  if (!at) return null;
  const first = readClock(at.s, timeZone);
  const last = at.e > at.s ? readClock(at.e - 1, timeZone) : first;
  if (first.day > day || last.day < day) return null;
  const [before, after] = [first.day < day, last.day > day];
  const s = before ? 0 : first.minute;
  const e = after ? DAY : at.e > at.s ? last.minute + 1 : s;
  return { s, e: e > s || at.e === at.s ? e : Math.min(DAY, s + Math.round((at.e - at.s) / MIN)), before, after };
}

/** Whether a timed entry lies, wholly or in part, on this day of the zone. */
export const touchesDay = (entry: Timed, day: string, timeZone: string): boolean => partOf(entry, day, timeZone) !== null;

/** The hours the grid of these days reaches over: the usual ones, and further for whatever lies outside, to the whole hour. */
export function hoursShown(days: readonly string[], timeZone: string, entries: readonly Timed[], usual: Range): Range {
  let { from, to } = usual;
  for (const entry of entries) {
    for (const day of days) {
      const part = partOf(entry, day, timeZone);
      if (!part) continue;
      from = Math.min(from, Math.floor(part.s / 60));
      // The hour it begins in is always whole, so that one without an end has a place too.
      to = Math.max(to, Math.ceil(part.e / 60), Math.floor(part.s / 60) + 1);
    }
  }
  return { from: Math.max(0, from), to: Math.min(24, to) };
}

/** The rules of the hours, the same for every day: where each lies in minutes below the top, and the minute of the day it stands for. */
export const rulesOf = ({ from, to }: Range): { at: number; minute: number }[] =>
  Array.from({ length: to - from }, (_, i) => ({ at: i * 60, minute: (from + i) * 60 }));

/**
 * The timed entries of one day, cut to the grid, each with the line it stands in. What overlaps (with the time blocked
 * around it counted) goes side by side; what does not, takes the whole width again. `least` is the fewest minutes
 * an entry is drawn long, so that a short one can be read and clicked, and it counts as that long when lines are laid.
 */
export function placeDay<T extends Timed>(day: string, timeZone: string, entries: readonly T[], range: Range, least: number): Block<T>[] {
  const [top, bottom] = [range.from * 60, range.to * 60];
  const seen = entries.flatMap((entry) => {
    const part = partOf(entry, day, timeZone);
    if (!part || part.s >= bottom || (part.e <= top && part.s < top)) return [];
    const high = Math.max(least, Math.min(part.e, bottom) - Math.max(part.s, top));
    // A short one at the very end moves up rather than out of the grid.
    const s = Math.max(top, Math.min(Math.max(part.s, top), bottom - high));
    const [before, after] = [Math.max(0, entry.before ?? 0), Math.max(0, entry.after ?? 0)];
    const marginTop = part.before || part.s < top ? 0 : Math.min(before, s - top);
    const marginBottom = part.after || part.e > bottom ? 0 : Math.min(after, bottom - s - high);
    return [{ entry, s, high, marginTop, marginBottom, from: s - (part.before ? 0 : before), to: s + high + (part.after ? 0 : after), before: part.before, after: part.after }];
  });
  seen.sort((a, b) => a.from - b.from || b.to - a.to);

  const placed: Block<T>[] = [];
  let ends: number[] = []; // per line of the cluster: when it is free again
  let cluster: Block<T>[] = [];
  let clusterEnd = -Infinity;
  const closeCluster = () => {
    for (const block of cluster) block.lanes = Math.max(1, ends.length);
    ends = [];
    cluster = [];
  };
  for (const one of seen) {
    if (one.from >= clusterEnd) closeCluster();
    let lane = ends.findIndex((free) => free <= one.from);
    if (lane < 0) lane = ends.length;
    ends[lane] = one.to;
    clusterEnd = cluster.length ? Math.max(clusterEnd, one.to) : one.to;
    const block: Block<T> = { entry: one.entry, top: one.s - top, height: one.high, marginTop: one.marginTop, marginBottom: one.marginBottom, lane, lanes: 1, before: one.before, after: one.after };
    cluster.push(block);
    placed.push(block);
  }
  closeCluster();
  return placed;
}

/* ── Whose appointment it is, and which days ───────────────────────────────────────────────────────────────────── */

export type LaneColumn = { value: string; label: string; known: boolean };

/**
 * The columns of a day: one per option in the page's order, then one for each person who is not among the options (somebody
 * who left, a value typed into the data), then one for entries that name nobody. An option that is retired has one only
 * where something of it stands, or where there would be none at all. Without options: a single column.
 */
export function laneColumns(options: readonly Option[], values: readonly (string | null | undefined)[]): LaneColumn[] {
  if (options.length === 0) return [{ value: '', label: '', known: false }];
  const known = new Set(options.map((option) => option.value));
  const standing = options.filter((option) => !option.retired || values.includes(option.value));
  const strangers = [...new Set(values.filter((value): value is string => Boolean(value) && !known.has(value as string)))].sort((a, b) => a.localeCompare(b));
  return [
    ...(standing.length > 0 ? standing : options).map((option) => ({ value: option.value, label: option.label, known: true })),
    ...strangers.map((value) => ({ value, label: value, known: false })),
    ...(values.some((value) => !value) ? [{ value: '', label: '', known: false }] : []),
  ];
}

/** The days of a span around a day: its week (starting where the reader's week starts, 0 is Sunday) or the day. */
export function spanOf(span: 'week' | 'day', day: string, first: number): string[] {
  if (span === 'day') return [day];
  const lead = (new Date(`${day}T12:00:00Z`).getUTCDay() - first + 7) % 7;
  const start = addDays(day, -lead);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}
