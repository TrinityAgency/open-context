/** The arithmetic of the charts, with no React in it. */
import type { NumberFormat } from '../admin-types';

const ROUND = [1, 2, 5, 10];
const MINUTE = 60;
const HOUR = 3600;
const CLOCK = [1, 2, 5, 10, 15, 30, MINUTE, 2 * MINUTE, 5 * MINUTE, 10 * MINUTE, 15 * MINUTE, 30 * MINUTE, HOUR, 2 * HOUR, 3 * HOUR, 6 * HOUR, 12 * HOUR];

const clean = (n: number): number => Number(n.toPrecision(12));

function roundStep(raw: number, format: NumberFormat, whole: boolean): number {
  if (format === 'duration') {
    const step = CLOCK.find((s) => s >= raw);
    if (step) return step;
    return roundStep(raw / (24 * HOUR), 'number', true) * 24 * HOUR;
  }
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = clean((ROUND.find((r) => r * power >= raw * 0.999) ?? 10) * power);
  return whole ? Math.max(1, step) : step;
}

/** Few round values that enclose low and high. Steps are 1, 2 or 5 times a power of ten, or whole minutes and hours. */
export function ticks(low: number, high: number, format: NumberFormat, options: { whole?: boolean; want?: number } = {}): number[] {
  if (!(high > low)) return [low];
  const step = roundStep((high - low) / (options.want ?? 4), format, options.whole ?? false);
  const from = Math.floor(clean(low / step));
  const to = Math.ceil(clean(high / step));
  return Array.from({ length: to - from + 1 }, (_, i) => clean((from + i) * step));
}

/**
 * The lowest and highest value an axis must show. Bars and areas are lengths, so they start at zero; a line may leave
 * zero when its whole movement would otherwise be a flat stroke at the top.
 */
export function extent(values: readonly number[], fromZero: boolean): { low: number; high: number } {
  let low = Infinity;
  let high = -Infinity;
  for (const v of values) {
    if (!Number.isFinite(v)) continue;
    if (v < low) low = v;
    if (v > high) high = v;
  }
  if (low > high) return { low: 0, high: 0 };
  const flat = high - low < 0.3 * Math.max(Math.abs(high), Math.abs(low));
  if (!fromZero && flat && high > low && (low > 0 || high < 0)) return { low, high };
  return { low: Math.min(0, low), high: Math.max(0, high) };
}

/** Maps a value to a distance from the top. */
export const scaleY = (low: number, high: number, top: number, height: number) => (value: number): number =>
  high === low ? top + height : top + height - ((value - low) / (high - low)) * height;

export type Point = { x: number; y: number };

const r = (n: number): string => String(Math.round(n * 10) / 10);

/** A straight line through the points; a missing point leaves a gap. */
export function linePath(points: readonly (Point | null)[]): string {
  let path = '';
  let pen = false;
  for (const p of points) {
    if (!p) {
      pen = false;
      continue;
    }
    path += `${pen ? 'L' : 'M'}${r(p.x)} ${r(p.y)}`;
    pen = true;
  }
  return path;
}

/** The surface between a line and its floor, one closed shape per unbroken run. */
export function areaPath(points: readonly (Point | null)[], floor: (index: number) => number): string {
  let path = '';
  let run: { x: number; y: number; floor: number }[] = [];
  const close = () => {
    const first = run[0];
    if (first && run.length > 1) {
      path += run.map((p, i) => `${i ? 'L' : 'M'}${r(p.x)} ${r(p.y)}`).join('');
      path += [...run].reverse().map((p) => `L${r(p.x)} ${r(p.floor)}`).join('') + 'Z';
    }
    run = [];
  };
  points.forEach((p, i) => (p ? run.push({ ...p, floor: floor(i) }) : close()));
  close();
  return path;
}

const EVERY = [1, 2, 3, 4, 5, 7, 10, 14, 15, 21, 30, 45, 60, 90, 120, 180, 365];

/** Which labels of an axis fit side by side. Counted from the end, so the latest one is always named. */
export function pickLabels(count: number, width: number, labelWidth: number): number[] {
  if (count <= 0) return [];
  const room = Math.max(1, Math.floor(width / Math.max(1, labelWidth)));
  const step = EVERY.find((s) => Math.ceil(count / s) <= room) ?? count;
  const picked: number[] = [];
  for (let i = count - 1; i >= 0; i -= step) picked.unshift(i);
  return picked;
}

/** About how wide a text is at 11 px. Close enough to leave room for it; nothing is cut at this width. */
export const textWidth = (text: string): number => Math.ceil(text.length * 6.2);

/** Shortens a text to about this many pixels at 11 px. */
export function cut(text: string, width: number): string {
  const fits = Math.max(2, Math.floor(width / 6.2));
  return text.length <= fits ? text : `${text.slice(0, fits - 1).trimEnd()}…`;
}

/**
 * Moves labels apart that would stand on each other, as little as possible, inside top…bottom. Returns the new places
 * in the order given.
 */
export function spread(places: readonly number[], gap: number, top: number, bottom: number): number[] {
  const order = places.map((y, i) => ({ y, i })).sort((a, b) => a.y - b.y);
  let last = -Infinity;
  for (const p of order) {
    p.y = Math.max(p.y, last + gap, top);
    last = p.y;
  }
  last = Infinity;
  for (const p of [...order].reverse()) {
    p.y = Math.min(p.y, last - gap, bottom);
    last = p.y;
  }
  const out = [...places];
  for (const p of order) out[p.i] = p.y;
  return out;
}

/** True when the short form ("1.2K") says every value exactly, so an axis may use it. */
export const shortIsExact = (values: readonly number[]): boolean =>
  values.every((value) => {
    let n = Math.abs(value);
    while (n >= 1000) n /= 1000;
    return Math.abs(n * 10 - Math.round(n * 10)) < 1e-6;
  });
