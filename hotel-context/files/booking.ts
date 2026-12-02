import type { DateFormat, HotelContext, StaySearchMapping } from './hotel-types';
import { pick } from './localize';

/** What a link to the booking engine may carry. Dates are ISO (YYYY-MM-DD); `room` is a room id of the context. */
export type BookingQuery = { room?: string; arrival?: string; departure?: string; adults?: number; children?: number };

/** The props a stay-search form needs: the engine's action and parameter names, and the rooms in one language. */
export type StaySearchConfig = {
  action: string;
  fields: StaySearchMapping['fields'];
  dateFormat: DateFormat;
  hidden: Record<string, string>;
  rooms?: { value: string; label: string }[];
};

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Throws unless `value` is a date that exists, written YYYY-MM-DD. */
function checkDate(value: string, name: string): void {
  const m = ISO_DATE.exec(value);
  const [year, month, day] = m ? [Number(m[1]), Number(m[2]), Number(m[3])] : [NaN, NaN, NaN];
  const date = new Date(Date.UTC(year, month - 1, day));
  if (!m || date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    throw new Error(`bookingHref: ${name} "${value}" is not a date (YYYY-MM-DD)`);
  }
}

/** An ISO date in the engine's format. */
function formatDate(iso: string, format: DateFormat): string {
  const [year, month, day] = iso.split('-');
  if (format === 'DD/MM/YYYY') return `${day}/${month}/${year}`;
  if (format === 'MM/DD/YYYY') return `${month}/${day}/${year}`;
  if (format === 'DD.MM.YYYY') return `${day}.${month}.${year}`;
  return iso;
}

/**
 * A link to the hotel's own booking engine, or null when it has none.
 * - Nothing asked: the engine's URL, as given.
 * - A room: `roomUrl` with `{room}` replaced by the room's code (or its id), encoded; else the engine's URL.
 * - Dates or guests, with a `search` mapping: the search action with its own query first, then the hidden values, then
 *   arrival, departure, adults, children and room, dates in the engine's format. Without a mapping they are dropped.
 * Throws on an unknown room, a date that does not exist, or a departure not after the arrival.
 */
export function bookingHref(ctx: HotelContext, query: BookingQuery = {}): string | null {
  const engine = ctx.booking.engine;
  if (!engine) return null;
  const { room, arrival, departure, adults, children } = query;
  if (room !== undefined && !ctx.rooms.some((r) => r.id === room)) throw new Error(`bookingHref: unknown room "${room}"`);
  if (arrival !== undefined) checkDate(arrival, 'arrival');
  if (departure !== undefined) checkDate(departure, 'departure');
  if (arrival !== undefined && departure !== undefined && departure <= arrival) {
    throw new Error(`bookingHref: departure ${departure} is not after arrival ${arrival}`);
  }
  const code = room === undefined ? undefined : (engine.roomCodes?.[room] ?? room);

  const search = engine.search;
  if (search && [arrival, departure, adults, children].some((v) => v !== undefined)) {
    const target = new URL(search.action);
    const params = new URLSearchParams(target.search);
    for (const [key, value] of Object.entries(search.hidden ?? {})) params.append(key, value);
    const { fields } = search;
    if (arrival !== undefined) params.append(fields.arrival, formatDate(arrival, search.dateFormat));
    if (departure !== undefined) params.append(fields.departure, formatDate(departure, search.dateFormat));
    if (adults !== undefined) params.append(fields.adults, String(adults));
    if (children !== undefined && fields.children) params.append(fields.children, String(children));
    if (code !== undefined && fields.room) params.append(fields.room, code);
    target.search = params.toString();
    return target.toString();
  }
  if (code !== undefined && engine.roomUrl) return engine.roomUrl.replace('{room}', encodeURIComponent(code));
  return engine.url;
}

/**
 * The stay-search form's props in one language, or null when the engine has no search mapping. The action is returned
 * as written (a form moves its query into hidden inputs itself); the rooms come only when the mapping names a room field.
 */
export function staySearchProps(ctx: HotelContext, lang: string): StaySearchConfig | null {
  const engine = ctx.booking.engine;
  if (!engine?.search) return null;
  const { search } = engine;
  const config: StaySearchConfig = {
    action: search.action,
    fields: { ...search.fields },
    dateFormat: search.dateFormat,
    hidden: { ...(search.hidden ?? {}) },
  };
  if (search.fields.room) {
    config.rooms = ctx.rooms.map((room, i) => ({
      value: engine.roomCodes?.[room.id] ?? room.id,
      label: pick(room.name, lang, `rooms[${i}].name`),
    }));
  }
  return config;
}
