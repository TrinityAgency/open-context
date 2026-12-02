import { findAmounts } from './amounts';
import type { HotelContext, Localized } from './hotel-types';
import { hotelContextSchema } from './schema';

/** One fault (or warning) and where it is: keys joined with `.`, indexes as `[n]`, e.g. `rooms[2].amenities[4].de`. */
export type Problem = { path: string; message: string };
export type CheckResult =
  | { ok: true; context: HotelContext; warnings: Problem[] }
  | { ok: false; errors: Problem[]; warnings: Problem[] };

type Segment = string | number;

function formatPath(segments: readonly Segment[]): string {
  if (segments.length === 0) return '(the file)';
  return segments.map((s, i) => (typeof s === 'number' ? `[${s}]` : i === 0 ? s : `.${s}`)).join('');
}

const PRICE_LIKE = /price|rate|amount|cost|fee|availab/i;
const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const TIME = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
const COUNTRY = /^[A-Z]{2}$/;
const CURRENCY = /^[A-Z]{3}$/;

/** The value at a path of the raw input, to tell a missing key from a wrong one (any zod version). */
function valueAt(input: unknown, segments: readonly Segment[]): unknown {
  let value = input;
  for (const s of segments) {
    if (value === null || typeof value !== 'object') return undefined;
    value = (value as Record<Segment, unknown>)[s];
  }
  return value;
}

function shapeErrors(input: unknown, issues: readonly { code: string; path: readonly PropertyKey[]; message: string }[]): Problem[] {
  const problems: Problem[] = [];
  for (const issue of issues) {
    const path = issue.path.filter((s): s is Segment => typeof s === 'string' || typeof s === 'number');
    const keys = 'keys' in issue && Array.isArray(issue.keys) ? (issue.keys as string[]) : null;
    if (issue.code === 'unrecognized_keys' && keys) {
      for (const key of keys) {
        const hint = PRICE_LIKE.test(key) ? ' (prices and availability come from the booking engine, never from this file)' : '';
        problems.push({ path: formatPath([...path, key]), message: `unknown key${hint}` });
      }
    } else if (issue.code === 'invalid_type' && valueAt(input, path) === undefined) {
      problems.push({ path: formatPath(path), message: 'required' });
    } else if (issue.code === 'too_small' && valueAt(input, path) === '') {
      problems.push({ path: formatPath(path), message: 'empty (a value is required)' });
    } else {
      problems.push({ path: formatPath(path), message: issue.message.charAt(0).toLowerCase() + issue.message.slice(1) });
    }
  }
  return problems;
}

/** A tag's canonical BCP 47 form, or null when it is no language tag. */
function canonicalTag(tag: string): string | null {
  try {
    return Intl.getCanonicalLocales(tag)[0] ?? null;
  } catch {
    return null;
  }
}

function isTimeZone(zone: string): boolean {
  try {
    new Intl.DateTimeFormat('en', { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}

function httpsProblem(value: string): string | null {
  try {
    return new URL(value).protocol === 'https:' ? null : `"${value}" is not an https URL`;
  } catch {
    return `"${value}" is not a URL (an https URL is needed)`;
  }
}

/** Every localized text of a context with its path, in file order. */
function* localizedTexts(ctx: HotelContext): Generator<[string, Localized]> {
  if (ctx.hotel.registration) yield ['hotel.registration.label', ctx.hotel.registration.label];
  for (const [i, room] of ctx.rooms.entries()) {
    const at = `rooms[${i}]`;
    yield [`${at}.name`, room.name];
    yield [`${at}.summary`, room.summary];
    yield [`${at}.description`, room.description];
    for (const [j, text] of room.amenities.entries()) yield [`${at}.amenities[${j}]`, text];
    for (const [j, text] of (room.accessibility ?? []).entries()) yield [`${at}.accessibility[${j}]`, text];
    if (room.view) yield [`${at}.view`, room.view];
  }
  const p = ctx.policies;
  for (const key of ['cancellation', 'children', 'pets', 'smoking'] as const) yield [`policies.${key}`, p[key]];
  if (p.payment) yield ['policies.payment', p.payment];
  if (p.deposit) yield ['policies.deposit', p.deposit];
  for (const [i, item] of (p.more ?? []).entries()) {
    yield [`policies.more[${i}].title`, item.title];
    yield [`policies.more[${i}].text`, item.text];
  }
  for (const [i, facility] of ctx.facilities.entries()) {
    yield [`facilities[${i}].name`, facility.name];
    if (facility.description) yield [`facilities[${i}].description`, facility.description];
    if (facility.hours) yield [`facilities[${i}].hours`, facility.hours];
  }
  for (const [i, entry] of ctx.faq.entries()) {
    yield [`faq[${i}].question`, entry.question];
    yield [`faq[${i}].answer`, entry.answer];
  }
  if (ctx.tone) yield ['tone.style', ctx.tone.style];
  if (ctx.handover) yield ['handover.hours', ctx.handover.hours];
}

/** The rules a schema cannot say, on a context whose shape is valid. */
function ruleErrors(ctx: HotelContext): Problem[] {
  const errors: Problem[] = [];
  const err = (path: string, message: string) => errors.push({ path, message });

  // languages: canonical BCP 47 tags, each once; the default among them
  const list = ctx.languages.list;
  let languagesOk = true;
  list.forEach((tag, i) => {
    const canonical = canonicalTag(tag);
    const at = `languages.list[${i}]`;
    if (canonical === null) err(at, `"${tag}" is not a BCP 47 language tag`);
    else if (canonical !== tag) err(at, `"${tag}" is not in canonical form: write "${canonical}"`);
    else if (list.indexOf(tag) !== i) err(at, `"${tag}" is listed twice`);
    else return;
    languagesOk = false;
  });
  if (!list.includes(ctx.languages.default)) err('languages.default', `"${ctx.languages.default}" is not in languages.list`);

  // every localized text and every per-language list holds exactly the listed languages (R65)
  const languagesOf = (path: string, record: Record<string, unknown>, more?: (lang: string, value: unknown) => string | null) => {
    for (const lang of list) {
      if (!Object.hasOwn(record, lang)) err(`${path}.${lang}`, `missing ${lang}`);
      else if (more) {
        const problem = more(lang, record[lang]);
        if (problem) err(`${path}.${lang}`, problem);
      }
    }
    for (const key of Object.keys(record)) if (!list.includes(key)) err(`${path}.${key}`, `not a listed language (languages.list: ${list.join(', ')})`);
  };
  if (languagesOk) {
    for (const [path, text] of localizedTexts(ctx)) {
      languagesOf(path, text, (_, value) => (typeof value === 'string' && value.trim() === '' ? 'empty text (a missing translation)' : null));
    }
    ctx.faq.forEach((entry, i) =>
      languagesOf(`faq[${i}].keywords`, entry.keywords, (_, words) => (Array.isArray(words) && words.length === 0 ? 'no keywords' : null)),
    );
    if (ctx.tone) languagesOf('tone.never', ctx.tone.never);
  }

  // ids: lowercase words joined by hyphens, unique in each list (named at the second)
  const uniqueIds = (items: readonly { id: string }[], at: string) => {
    const first = new Map<string, number>();
    items.forEach((item, i) => {
      const path = `${at}[${i}].id`;
      if (!ID.test(item.id)) err(path, `"${item.id}" is not lowercase letters and digits joined by hyphens`);
      const seen = first.get(item.id);
      if (seen === undefined) first.set(item.id, i);
      else err(path, `duplicate id "${item.id}" (first at ${at}[${seen}])`);
    });
  };
  uniqueIds(ctx.rooms, 'rooms');
  uniqueIds(ctx.facilities, 'facilities');
  uniqueIds(ctx.faq, 'faq');
  uniqueIds(ctx.policies.more ?? [], 'policies.more');

  // one room type at least, each sleeping no more adults and no more children than its max
  if (ctx.rooms.length === 0) err('rooms', 'one room type at least');
  ctx.rooms.forEach((room, i) => {
    const { adults, children, max } = room.occupancy;
    if (adults > max) err(`rooms[${i}].occupancy.adults`, `${adults} adults, but the room sleeps ${max} at most`);
    if (children !== undefined && children > max) err(`rooms[${i}].occupancy.children`, `${children} children, but the room sleeps ${max} at most`);
  });

  // the rooms' counts sum to roomsTotal when every room has one
  if (ctx.rooms.length > 0 && ctx.rooms.every((room) => room.count !== undefined)) {
    const sum = ctx.rooms.reduce((total, room) => total + (room.count ?? 0), 0);
    if (sum !== ctx.hotel.roomsTotal) err('rooms', `the rooms' counts sum to ${sum}, but hotel.roomsTotal is ${ctx.hotel.roomsTotal}`);
  }

  if (ctx.faq.length < 5) err('faq', `5 entries at least, ${ctx.faq.length} given`);

  // formats
  const times: [string, string | undefined][] = [
    ['policies.checkIn.from', ctx.policies.checkIn.from],
    ['policies.checkIn.until', ctx.policies.checkIn.until],
    ['policies.checkOut.until', ctx.policies.checkOut.until],
  ];
  for (const [path, time] of times) if (time !== undefined && !TIME.test(time)) err(path, `"${time}" is not a time as HH:MM (00:00 to 23:59)`);
  const { address, currency, timezone, website } = ctx.hotel;
  if (!COUNTRY.test(address.country)) err('hotel.address.country', `"${address.country}" is not an ISO 3166-1 alpha-2 code (two capital letters)`);
  if (!CURRENCY.test(currency)) err('hotel.currency', `"${currency}" is not an ISO 4217 code (three capital letters)`);
  if (!isTimeZone(timezone)) err('hotel.timezone', `"${timezone}" is not an IANA time zone`);

  // URLs are https; roomUrl holds {room}; roomCodes name rooms
  const urls: [string, string | undefined][] = [['hotel.website', website]];
  const engine = ctx.booking.engine;
  if (engine) urls.push(['booking.engine.url', engine.url], ['booking.engine.roomUrl', engine.roomUrl], ['booking.engine.search.action', engine.search?.action]);
  for (const [path, url] of urls) {
    const problem = url === undefined ? null : httpsProblem(url);
    if (problem) err(path, problem);
  }
  if (engine?.roomUrl !== undefined && !engine.roomUrl.includes('{room}')) err('booking.engine.roomUrl', 'has no {room} placeholder for the room code');
  const roomIds = new Set(ctx.rooms.map((room) => room.id));
  for (const key of Object.keys(engine?.roomCodes ?? {})) {
    if (!roomIds.has(key)) err(`booking.engine.roomCodes.${key}`, `"${key}" is no room id`);
  }
  return errors;
}

/** A currency amount in any localized text: a warning, since the site shows no price (H2). */
function amountWarnings(ctx: HotelContext): Problem[] {
  const warnings: Problem[] = [];
  const currency = ctx.hotel.currency;
  for (const [path, text] of localizedTexts(ctx)) {
    for (const [lang, value] of Object.entries(text)) {
      for (const hit of findAmounts(value, { lang, currency })) {
        warnings.push({ path: `${path}.${lang}`, message: `amount "${hit}" in text (H2)` });
      }
    }
  }
  return warnings;
}

/** Checks a parsed hotel.context.json: its shape, then every rule. Every fault is named with its path. */
export function checkHotelContext(input: unknown): CheckResult {
  const parsed = hotelContextSchema.safeParse(input);
  if (!parsed.success) return { ok: false, errors: shapeErrors(input, parsed.error.issues), warnings: [] };
  const ctx: HotelContext = parsed.data;
  const errors = ruleErrors(ctx);
  const warnings = amountWarnings(ctx);
  return errors.length > 0 ? { ok: false, errors, warnings } : { ok: true, context: ctx, warnings };
}

/**
 * The context, or one Error naming the source and then every fault, one line each, so a build stops on a bad file.
 * `input` is the parsed JSON (an import) or its text.
 */
export function loadHotelContext(input: unknown, source = 'hotel.context.json'): HotelContext {
  let value = input;
  if (typeof input === 'string') {
    try {
      value = JSON.parse(input);
    } catch (error) {
      throw new Error(`${source}: not valid JSON: ${(error as Error).message}`);
    }
  }
  const result = checkHotelContext(value);
  if (!result.ok) throw new Error(`${source}:\n${result.errors.map((e) => `  ${e.path}: ${e.message}`).join('\n')}`);
  return result.context;
}
