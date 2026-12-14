import type { Field, Value } from '../admin-types';
import type { AdminLabels } from '../labels';
import { formats } from '../ui/format';

/** What the messages need to write a bound the way people here write it ("€5.00", "12 %"). */
export type Place = { locale: string; currency: string; timeZone: string; now: string; labels: AdminLabels };

type Checked = { value: Value } | { problem: string };

const isEmpty = (raw: unknown): boolean =>
  raw === undefined || raw === null || (typeof raw === 'string' && raw.trim() === '') || (Array.isArray(raw) && raw.length === 0);

/** "2026-02-30" has the shape of a date and is none; a Date would quietly make it March. */
function isDay(text: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const day = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(day.getTime()) && day.toISOString().startsWith(text);
}

/** A moment needs its zone: without one it means another time on every computer. */
const isMoment = (text: string): boolean =>
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/.test(text) && isDay(text.slice(0, 10)) && !Number.isNaN(Date.parse(text));

/** Only the web: a `javascript:` address kept today is a script someone clicks tomorrow. */
function isWebAddress(text: string): boolean {
  try {
    return ['http:', 'https:'].includes(new URL(text).protocol);
  } catch {
    return false;
  }
}

function checkNumber(field: Field, raw: unknown, place: Place): Checked {
  const { labels } = place;
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return { problem: labels.wrongNumber };
  if (field.kind === 'money' && !Number.isSafeInteger(raw)) return { problem: labels.wrongMoney };
  const { min, max } = field.edit ?? {};
  const say = (bound: number) => formats(place, labels).figure(bound, field.kind === 'money' || field.kind === 'percent' ? field.kind : 'number');
  if (min !== undefined && raw < min) return { problem: labels.tooSmall.replace('{min}', say(min)) };
  if (max !== undefined && raw > max) return { problem: labels.tooLarge.replace('{max}', say(max)) };
  return { value: raw };
}

function checkText(field: Field, raw: unknown, { labels }: Place): Checked {
  if (typeof raw !== 'string') return { problem: labels.wrongText };
  const text = raw.trim();
  const max = field.edit?.maxLength;
  if (max !== undefined && text.length > max) return { problem: labels.tooLong.replace('{max}', String(max)) };
  if (field.kind === 'date' && !isDay(text)) return { problem: labels.wrongDate };
  if (field.kind === 'datetime' && !isMoment(text)) return { problem: labels.wrongDateTime };
  if (field.kind === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) return { problem: labels.wrongEmail };
  if (field.kind === 'phone' && !/^\+?[\d\s()./-]{3,}$/.test(text)) return { problem: labels.wrongPhone };
  if (field.kind === 'url' && !isWebAddress(text)) return { problem: labels.wrongUrl };
  return { value: text };
}

/** `held`: what the record has already. Something retired may stay where it stands; it cannot be chosen anew. */
function checkValue(field: Field, raw: unknown, place: Place, held: Value | undefined): Checked {
  const { labels } = place;
  const offered = field.options && new Set(field.options.filter((option) => !option.retired || held === option.value || (Array.isArray(held) && held.includes(option.value))).map((option) => option.value));
  switch (field.kind) {
    case 'boolean':
      return typeof raw === 'boolean' ? { value: raw } : { problem: labels.wrongSwitch };
    case 'number': case 'money': case 'percent': case 'progress':
      return checkNumber(field, raw, place);
    case 'tags': {
      if (!Array.isArray(raw) || !raw.every((tag): tag is string => typeof tag === 'string')) return { problem: labels.wrongOption };
      const tags = [...new Set(raw.map((tag) => tag.trim()).filter(Boolean))];
      return offered && !tags.every((tag) => offered.has(tag)) ? { problem: labels.wrongOption } : { value: tags };
    }
    case 'lines': case 'trend':
      return { problem: labels.notAvailable };
    default:
      if (offered || field.kind === 'status') return typeof raw === 'string' && offered?.has(raw) ? { value: raw } : { problem: labels.wrongOption };
      return checkText(field, raw, place);
  }
}

/**
 * What came in, against the fields the action asks for. Only those fields go on: anything else is dropped. A field left
 * out stays out; a field sent empty goes on as null (an empty list for tags), so an edit can clear it. `stored`: the
 * values the form started from. A required field left out is then unchanged where it has a value there, and missing where
 * it has none, which is also true of everything the form asks beyond the record ("Reason").
 */
export function checkInput(fields: readonly Field[], input: Readonly<Record<string, unknown>>, place: Place, stored?: Readonly<Record<string, Value>>): { values: Record<string, Value>; problems: Record<string, string> } {
  const values: Record<string, Value> = {};
  const problems: Record<string, string> = {};
  for (const field of fields) {
    const raw = Object.hasOwn(input, field.key) ? input[field.key] : undefined;
    if (raw === undefined && stored && !isEmpty(stored[field.key])) continue;
    if (isEmpty(raw)) {
      if (field.edit?.required && field.kind !== 'boolean') problems[field.key] = place.labels.required;
      else if (raw !== undefined) values[field.key] = field.kind === 'tags' ? [] : null;
      continue;
    }
    const checked = checkValue(field, raw, place, stored?.[field.key]);
    if ('value' in checked) values[field.key] = checked.value;
    else problems[field.key] = checked.problem;
  }
  return { values, problems };
}
