import type { Field, Value } from '../admin-types';

/** Where a typed value is read: the language decides the decimal sign, the money its decimals. */
export type Place = { locale: string; currency: string; timeZone: string };

/* ── Numbers as people type them ────────────────────────────────────────────────────────────────────────────────── */

type Kind = Field['kind'];

const FIGURES: readonly Kind[] = ['money', 'percent', 'number', 'progress'];

/** True for the kinds that are typed as a figure and kept as a number. */
export const isFigure = (kind: Kind): boolean => FIGURES.includes(kind);

/** How a language writes one kind of figure. `last` and `others` are the lengths of its groups: 3 and 3, in India 3 and 2. */
type Script = { digits: string; group: string; decimal: string; last: number; others: number };

const scripts = new Map<string, Script>();
const affixes = new Map<string, readonly string[]>();

/** Invisible marks that keep a sign on its side in a text written from right to left. */
const unmarked = (text: string): string => text.replace(/[؜‎‏‪-‮⁦-⁩]/g, '');
/** The spaces and the apostrophes a group can be set apart with look alike, and no keyboard has them all. */
const plain = (text: string): string => unmarked(text).replace(/\s/g, ' ').replace(/’/g, "'");

/** Money can have other signs than a bare number: a Swiss amount in French is 1'234.50, a Swiss length 1'234,5. */
const styleOf = (kind: Kind, currency: string): Intl.NumberFormatOptions => (kind === 'money' ? { style: 'currency', currency } : {});

function scriptOf(kind: Kind, { locale, currency }: Place, latin: boolean): Script {
  const key = [locale, kind === 'money' ? currency : '', latin].join();
  const known = scripts.get(key);
  if (known) return known;
  const system = latin ? { numberingSystem: 'latn' } : {};
  const parts = new Intl.NumberFormat(locale, { ...styleOf(kind, currency), ...system, useGrouping: true, minimumFractionDigits: 1, maximumFractionDigits: 1 }).formatToParts(123456789012.5);
  const groups = parts.filter((part) => part.type === 'integer').map((part) => [...part.value].length);
  const sign = (type: 'group' | 'decimal', fallback: string) => plain(parts.find((part) => part.type === type)?.value ?? fallback);
  const script: Script = {
    digits: [...new Intl.NumberFormat(locale, { ...system, useGrouping: false }).format(9876543210)].reverse().join(''),
    group: sign('group', ''),
    decimal: sign('decimal', '.'),
    last: groups.at(-1) ?? 3,
    others: groups.at(-2) ?? 3,
  };
  scripts.set(key, script);
  return script;
}

/** What may stand beside the figure: the signs of this admin's own money, or the percent sign. */
function affixesOf(kind: Kind, { locale, currency }: Place): readonly string[] {
  if (kind !== 'money' && kind !== 'percent') return [];
  const key = [locale, kind === 'money' ? currency : '%'].join();
  const known = affixes.get(key);
  if (known) return known;
  const signs = kind === 'percent'
    ? ['%', ...new Intl.NumberFormat(locale, { style: 'percent' }).formatToParts(1).filter((part) => part.type === 'percentSign').map((part) => part.value)]
    : (['symbol', 'narrowSymbol', 'code'] as const).flatMap((currencyDisplay) => new Intl.NumberFormat(locale, { style: 'currency', currency, currencyDisplay }).formatToParts(1).filter((part) => part.type === 'currency').map((part) => part.value));
  const list = [...new Set(signs.map(plain))].sort((a, b) => b.length - a.length);
  affixes.set(key, list);
  return list;
}

/** "-12.50" for what was typed in this language, or null. It never guesses: an amount read wrongly is worse than asked again. */
function readDecimal(text: string, kind: Kind, place: Place): string | null {
  let rest = plain(text).trim();
  let sign: string | null = null;
  // Before the money sign or after it: "-€5", "€-5". A dash from a typesetter is a minus too.
  const takeSign = () => {
    if (sign !== null || !/^[-+−–]/.test(rest)) return;
    sign = rest.startsWith('+') ? '' : '-';
    rest = rest.slice(1).trimStart();
  };
  takeSign();
  const beside = affixesOf(kind, place).find((affix) => rest.startsWith(affix) || rest.endsWith(affix));
  if (beside) rest = (rest.startsWith(beside) ? rest.slice(beside.length) : rest.slice(0, -beside.length)).trim();
  takeSign();

  // Someone who writes other digits than 0 to 9 may still type these, and then uses the signs that go with them.
  const script = scriptOf(kind, place, /[0-9]/.test(rest));
  const numeral = (part: string): string | null => {
    const digits = [...part].map((digit) => [...script.digits].indexOf(digit));
    return digits.includes(-1) ? null : digits.join('');
  };
  const [whole = '', fraction = '', ...more] = rest.split(script.decimal);
  const groups = (script.group === '' ? [whole] : whole.split(script.group)).map(numeral);
  const after = numeral(fraction);
  if (more.length > 0 || after === null || groups.includes(null)) return null;
  const lengths = groups.map((group) => group?.length ?? 0);
  if (groups.length > 1) {
    const [first = 0, ...others] = lengths;
    const last = others.pop();
    if (first < 1 || first > script.others || last !== script.last || others.some((length) => length !== script.others)) return null;
  } else if (lengths[0] === 0 && after === '') return null;
  return `${sign ?? ''}${groups.join('') || '0'}${after && `.${after}`}`;
}

/** The decimals of this money: 2 for euros, 0 for yen. */
const minorDigits = ({ locale, currency }: Place): number =>
  new Intl.NumberFormat(locale, { style: 'currency', currency }).resolvedOptions().maximumFractionDigits ?? 2;

/** How far the kept number is from the typed one, as a power of ten: money in cents, percent as a ratio. */
const shiftOf = (kind: Kind, place: Place): number => (kind === 'money' ? minorDigits(place) : kind === 'percent' ? -2 : 0);

/** Moves the point in the text, not by multiplying, so 1.15 becomes 115 and not 114.99999999999999. */
function shift(figure: string, by: number): string {
  const [digits = '', power = '0'] = figure.split('e');
  return `${digits}e${Number(power) + by}`;
}

/** "1.50e2" and "150" are the same figure: its digits without the zeros around them, and where the last one stands. */
function bare(figure: string): string {
  const [number = '', power = '0'] = figure.replace(/^-/, '').split('e');
  const [whole = '', fraction = ''] = number.split('.');
  const digits = `${whole}${fraction}`.replace(/^0+/, '');
  const kept = digits.replace(/0+$/, '');
  return kept === '' ? '0' : `${kept}e${Number(power) - fraction.length + digits.length - kept.length}`;
}

/**
 * What the person typed → what is kept. Empty is null; what cannot be read for certain, or has more digits than a
 * number can hold, stays the text it is, so the rules refuse it at the field.
 */
export function readFigure(text: string, kind: Kind, place: Place): Value {
  if (text.trim() === '') return null;
  const typed = readDecimal(text, kind, place);
  if (typed === null) return text;
  const moved = shift(typed, shiftOf(kind, place));
  const kept = Number(moved);
  if (!Number.isFinite(kept) || bare(String(kept)) !== bare(moved)) return text;
  return kept === 0 ? 0 : kept;
}

const write = (figure: number, kind: Kind, place: Place, useGrouping: boolean): string =>
  new Intl.NumberFormat(place.locale, { ...styleOf(kind, place.currency), useGrouping, minimumFractionDigits: kind === 'money' ? minorDigits(place) : 0, maximumFractionDigits: 20 })
    .formatToParts(figure)
    .filter(({ type }) => type !== 'currency' && type !== 'literal')
    .map(({ value }) => value)
    .join('');

/** What is kept → what stands in the field, without the group signs that get in the way of typing. */
export function writeFigure(value: Value | undefined, kind: Kind, place: Place): string {
  if (typeof value === 'string') return value;
  if (typeof value !== 'number' || !Number.isFinite(value)) return '';
  return write(Number(shift(String(value), -shiftOf(kind, place))), kind, place, false);
}

/** A figure as it is written here ("1,234.50"), for the sentence that says one could not be read. */
export const figureExample = (kind: Kind, place: Place): string =>
  kind === 'percent' ? write(12.5, kind, place, true) : write(kind === 'money' && minorDigits(place) === 0 ? 1234 : 1234.5, kind, place, true);

/* ── Moments in the admin's own time zone ───────────────────────────────────────────────────────────────────────── */

const wallClock = (at: Date, timeZone: string): string => {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(at);
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value ?? '00';
  return `${part('year')}-${part('month')}-${part('day')}T${part('hour')}:${part('minute')}`;
};

/** An ISO moment → "2026-06-15T09:30" as the clock on the admin's wall shows it. */
export function writeMoment(value: Value | undefined, timeZone: string): string {
  if (typeof value !== 'string' || value === '') return '';
  const at = new Date(value.length === 10 ? `${value}T12:00:00Z` : value);
  return Number.isNaN(at.getTime()) ? '' : wallClock(at, timeZone);
}

/** "2026-06-15T09:30" on the admin's wall → the ISO moment. */
export function readMoment(text: string, timeZone: string): Value {
  // Date.parse reads almost anything: an emptied field (":00Z") would come back as the year 2000.
  const asUtc = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(text) ? Date.parse(`${text}:00Z`) : Number.NaN;
  if (Number.isNaN(asUtc)) return null;
  // The offset depends on the moment we are looking for; the second look settles it on the days the clocks change.
  let at = asUtc;
  for (let look = 0; look < 2; look += 1) at = asUtc - (Date.parse(`${wallClock(new Date(at), timeZone)}:00Z`) - at);
  return new Date(at).toISOString();
}

/** A date field: the bare day. A moment is read as the day it falls on here. */
export function writeDay(value: Value | undefined, timeZone: string): string {
  if (typeof value !== 'string' || value === '') return '';
  return value.length === 10 ? value : writeMoment(value, timeZone).slice(0, 10);
}

/* ── Empty, and the same ───────────────────────────────────────────────────────────────────────────────────────── */

export const isEmpty = (value: Value | undefined): boolean =>
  value === null || value === undefined || (typeof value === 'string' && value.trim() === '') || (Array.isArray(value) && value.length === 0);

/** Same value, whatever it is made of: rows are plain JSON. An empty field is empty in every form. */
export const sameValue = (a: Value | undefined, b: Value | undefined): boolean =>
  a === b || (isEmpty(a) && isEmpty(b)) || JSON.stringify(a) === JSON.stringify(b);
