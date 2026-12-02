// The hotel's facts, read once from src/content/hotel.context.json and checked as the site builds: a fault stops
// `pnpm test`, `pnpm dev` and `pnpm build`, naming the file and every faulty path with its language
// (`rooms[2].amenities[3].de: missing de`). Pages never copy a fact; they read it here, mapped onto the parts' props.
// Runtime imports stay relative: next.config.ts reads this file before the `@/` alias exists.
import type { RoomEntry } from '../app/_page-rooms/rooms';
import {
  bookingHref,
  checkHotelContext,
  findAmounts,
  loadHotelContext,
  pick,
  type HotelContext,
  type HotelKind,
  type Problem,
} from '../modules/hotel-context';
import type { LodgingType } from '../utils/site-seo';
import json from './hotel.context.json';
import { LABELS, type SiteLabels } from './labels';
import { photos } from './photos';

/** Where the facts live, as every fault names it. */
export const CONTEXT_FILE = 'src/content/hotel.context.json';

/** The checked context. Importing this module checks the file; a fault throws one error naming every path. */
export const HOTEL: HotelContext = loadHotelContext(json, CONTEXT_FILE);

/**
 * The schema.org lodging type of each kind of house, as search engines read the home page's data: a guesthouse is a
 * bed and breakfast there, an apartment hotel a hotel and a holiday let a vacation rental.
 */
const LODGING_TYPES: Record<HotelKind, LodgingType> = {
  hotel: 'Hotel',
  guesthouse: 'BedAndBreakfast',
  'bed-and-breakfast': 'BedAndBreakfast',
  hostel: 'Hostel',
  resort: 'Resort',
  'apartment-hotel': 'Hotel',
  'holiday-let': 'VacationRental',
};

export function lodgingType(kind: HotelKind): LodgingType {
  return LODGING_TYPES[kind];
}

/**
 * Every label set one language takes over unchanged from another (`fr.contact is de.contact`): a labels file copied
 * from another language's, whose parts' sets were never written out in its own, would show that language's text on
 * every page. src/content/hotel.test.ts fails on any.
 */
export function borrowedLabels(labels: Record<string, SiteLabels> = LABELS): string[] {
  const tags = Object.keys(labels);
  return tags.flatMap((tag, i) =>
    tags.slice(0, i).flatMap((earlier) => {
      const mine = labels[tag] as Record<string, unknown>;
      const theirs = labels[earlier] as Record<string, unknown>;
      return Object.keys(mine)
        .filter((set) => JSON.stringify(mine[set]) === JSON.stringify(theirs[set]))
        .map((set) => `${tag}.${set} is ${earlier}.${set}`);
    }),
  );
}

/** The labels of one of the context's languages; throws for a language without a labels file (src/content/labels). */
export function labelsFor(lang: string): SiteLabels {
  const labels = LABELS[lang];
  if (!labels) throw new Error(`src/content/labels: no labels for ${lang} (add src/content/labels/${lang}.ts and its line in index.ts)`);
  return labels;
}

/**
 * The room types in one language, as `page-rooms` draws them: every text picked in `lang` (a missing one throws,
 * naming its path), the description's paragraphs split at blank lines, the beds named by the labels, the pictures from
 * src/content/photos.ts and the room's own booking page from the engine (none without one: the room page then asks).
 */
export function roomsFor(lang: string, hotel: HotelContext = HOTEL): RoomEntry[] {
  const pictures = photos(lang).rooms;
  const beds = labelsFor(lang).site.beds;
  return hotel.rooms.map((room, i) => {
    const text = (value: Record<string, string>, key: string) => pick(value, lang, `rooms[${i}].${key}`);
    const bookHref = bookingHref(hotel, { room: room.id });
    return {
      id: room.id,
      name: text(room.name, 'name'),
      summary: text(room.summary, 'summary'),
      description: text(room.description, 'description')
        .split(/\n\s*\n/)
        .map((paragraph) => paragraph.trim())
        .filter(Boolean),
      images: pictures[room.id] ?? [],
      ...(room.size ? { size: room.size } : {}),
      occupancy: room.occupancy,
      beds: room.beds.map((bed) => ({ label: beds[bed.type], count: bed.count })),
      amenities: room.amenities.map((amenity, j) => text(amenity, `amenities[${j}]`)),
      accessible: room.accessible,
      ...(room.accessibility ? { accessibility: room.accessibility.map((line, j) => text(line, `accessibility[${j}]`)) } : {}),
      ...(room.view ? { view: text(room.view, 'view') } : {}),
      ...(bookHref ? { bookHref } : {}),
    };
  });
}

/** The FAQ in one language, in the context's order: the question and its answer, as `section-faq` takes them. */
export function faqFor(lang: string, hotel: HotelContext = HOTEL): { question: string; answer: string }[] {
  return hotel.faq.map((entry, i) => ({
    question: pick(entry.question, lang, `faq[${i}].question`),
    answer: pick(entry.answer, lang, `faq[${i}].answer`),
  }));
}

/** The facilities in one language, as `section-features` items: the name, then the description and the hours. */
export function facilitiesFor(lang: string, hotel: HotelContext = HOTEL): { title: string; description: string }[] {
  return hotel.facilities.map((facility, i) => ({
    title: pick(facility.name, lang, `facilities[${i}].name`),
    description: [
      facility.description ? pick(facility.description, lang, `facilities[${i}].description`) : '',
      facility.hours ? pick(facility.hours, lang, `facilities[${i}].hours`) : '',
    ]
      .filter(Boolean)
      .join(' '),
  }));
}

/**
 * Every currency amount in `value`'s strings (a text object of the site, any depth), each named by its path below
 * `path` and its language (`TEXT.en.home.hero.lead`). The site shows no price (H2): prices come from the booking
 * engine, live. The context's own texts are checked by checkHotelContext's warnings.
 */
export function textAmounts(value: unknown, path: string, lang: string, currency: string = HOTEL.hotel.currency): Problem[] {
  if (typeof value === 'string') return findAmounts(value, { lang, currency }).map((hit) => ({ path, message: `amount "${hit}" in text (H2)` }));
  if (Array.isArray(value)) return value.flatMap((item, i) => textAmounts(item, `${path}[${i}]`, lang, currency));
  if (value !== null && typeof value === 'object') {
    return Object.entries(value).flatMap(([key, item]) => textAmounts(item, `${path}.${key}`, lang, currency));
  }
  return [];
}

/**
 * The amounts `pnpm test` refuses: every one in the context's texts (checkHotelContext's warnings, `rooms[0].description.en`)
 * and in the site's own text per language (`TEXT.de.home.hero.lead`), but those whose path `allowed` lists
 * (ALLOWED_AMOUNTS in src/content/allowed-amounts.ts, an allow list: empty, every amount fails).
 */
export function amountFaults(context: unknown, text: Record<string, unknown>, allowed: readonly string[]): Problem[] {
  const result = checkHotelContext(context);
  const currency = result.ok ? result.context.hotel.currency : HOTEL.hotel.currency;
  const site = Object.entries(text).flatMap(([lang, value]) => textAmounts(value, `TEXT.${lang}`, lang, currency));
  return [...result.warnings, ...site].filter((problem) => !allowed.includes(problem.path));
}

/**
 * Throws on every amount `amountFaults` finds, naming each path. next.config.ts calls it before Next starts, so an
 * amount stops `pnpm dev` and `pnpm build` as it fails `pnpm test`: a platform that builds the site without the tests
 * refuses a price as well (H2).
 */
export function assertNoAmounts(context: unknown, text: Record<string, unknown>, allowed: readonly string[]): void {
  const faults = amountFaults(context, text, allowed);
  if (faults.length === 0) return;
  throw new Error(
    [
      `${CONTEXT_FILE} or src/content/text.ts: no price on the site (H2), the booking engine shows prices, live. ` +
        'Take each amount out, or list its path in ALLOWED_AMOUNTS (src/content/allowed-amounts.ts) to state it on purpose:',
      ...faults.map((problem) => `  ${problem.path}: ${problem.message}`),
    ].join('\n'),
  );
}
