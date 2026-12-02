import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { bookingHref, checkHotelContext, loadHotelContext, pick } from '@/modules/hotel-context';
import SAMPLE from '@/modules/hotel-context/sample/hotel.context.json';
import json from './hotel.context.json';
import { amountFaults, assertNoAmounts, borrowedLabels, CONTEXT_FILE, HOTEL, labelsFor, roomsFor } from './hotel';
import { LABELS } from './labels';
import { LEGAL_TEXT } from './legal';
import { DEFAULT_LANGUAGE, LANGUAGES, languageOfPath, localePath, pageAlternates } from './locale';
import { PHOTO_TABLE, photos } from './photos';
import { ALLOWED_AMOUNTS } from './allowed-amounts';
import { ctaFor, siteUrl } from './site';
import { TEXT } from './text';

// The guards of the site's facts: the context is whole and checked, every language has its labels, text and picture
// texts, no price slips into any text, and the languages lead where they should.
// Two kinds of test: those of the site read their expectations from its own context, so they hold for any hotel's
// facts; those of a fault or an edge break a copy of hotel-context's own sample (src/modules/hotel-context/sample),
// which an owner never edits, so the paths and values they name stay put.

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Json = any;

/** A deep copy of hotel-context's own sample, to break on purpose. */
const sampleCopy = (): Json => structuredClone(SAMPLE);

/** A deep copy of this site's context, to vary on purpose. */
const siteCopy = (): Json => structuredClone(json);

const sorted = (list: Iterable<string>) => [...list].sort();

afterEach(() => {
  vi.doUnmock('./hotel.context.json');
  vi.resetModules();
});

describe('the context', () => {
  it(`${CONTEXT_FILE} passes the check`, () => {
    const result = checkHotelContext(json);
    expect(result.ok ? [] : result.errors).toEqual([]);
  });

  // Each fault stops `pnpm test` and `pnpm build` with the same text: the file, then each path with its fault.
  const faults: [string, (c: Json) => void, string][] = [
    ['a language missing deep inside', (c) => delete c.rooms[2].amenities[3].de, 'rooms[2].amenities[3].de: missing de'],
    ['a language the site does not list', (c) => (c.rooms[0].name['en-gb'] = 'Classic Double'), 'rooms[0].name.en-gb: not a listed language'],
    ['a tag not in canonical form', (c) => (c.languages.list = ['en', 'de', 'pt-br']), 'languages.list[2]: "pt-br" is not in canonical form: write "pt-BR"'],
    ['a room id used twice', (c) => (c.rooms[1].id = 'classic-double'), 'rooms[1].id: duplicate id "classic-double"'],
  ];
  for (const [what, breakIt, line] of faults) {
    it(`names ${what}: the file and the path`, () => {
      const broken = sampleCopy();
      breakIt(broken);
      expect(() => loadHotelContext(broken, CONTEXT_FILE)).toThrow(`${CONTEXT_FILE}:\n  ${line}`);
    });
  }

  it('stops the site where it is read: src/content/hotel.ts throws at import, naming the file and the path', async () => {
    const broken = sampleCopy();
    delete broken.rooms[2].amenities[3].de;
    vi.doMock('./hotel.context.json', () => ({ default: broken }));
    await expect(import('./hotel')).rejects.toThrow(`${CONTEXT_FILE}:\n  rooms[2].amenities[3].de: missing de`);
  });

  it('a syntax error stops the import, naming the file', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'context-'));
    try {
      const file = join(dir, 'hotel.context.json');
      writeFileSync(file, '{ "version": 1, "languages": ');
      await expect(import(/* @vite-ignore */ file)).rejects.toThrow(/hotel\.context\.json/);
      expect(() => loadHotelContext('{ "version": 1, "languages": ', CONTEXT_FILE)).toThrow(`${CONTEXT_FILE}: not valid JSON`);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe('no price in any text (H2)', () => {
  it('no amount stands in the context or the site’s text, but where ALLOWED_AMOUNTS lists its path', () => {
    expect(amountFaults(json, TEXT, ALLOWED_AMOUNTS)).toEqual([]);
  });

  it('a price stops `pnpm dev` and `pnpm build` too, naming its path: next.config.ts checks before Next starts', async () => {
    // A platform that builds the site itself runs no `pnpm test`, so the build must refuse a price as the tests do.
    const priced = siteCopy();
    priced.rooms[0].description[DEFAULT_LANGUAGE] = 'From €89 a night.';
    vi.doMock('./hotel.context.json', () => ({ default: priced }));
    await expect(import('../../next.config')).rejects.toThrow(`  rooms[0].description.${DEFAULT_LANGUAGE}: amount "€89"`);
  });

  it('the build lets through an amount whose path ALLOWED_AMOUNTS lists, as the tests do', () => {
    const priced = sampleCopy();
    priced.rooms[0].description.en = 'Our classic double, from €89 a night.';
    expect(() => assertNoAmounts(priced, {}, [])).toThrow(`${CONTEXT_FILE}`);
    expect(() => assertNoAmounts(priced, {}, ['rooms[0].description.en'])).not.toThrow();
  });

  it('a price in a room’s description fails, naming its path; listing the path in the allow list passes it', () => {
    const priced = sampleCopy();
    priced.rooms[0].description.en = 'Our classic double, from €89 a night.';
    expect(amountFaults(priced, {}, []).map((p) => p.path)).toEqual(['rooms[0].description.en']);
    expect(amountFaults(priced, {}, ['rooms[0].description.en'])).toEqual([]);
  });

  it('finds a price written every usual way, in a FAQ answer and in the site’s own text', () => {
    const priced = sampleCopy();
    priced.faq[0].answer.de = 'Frühstück kostet ab 89 € pro Person.';
    priced.faq[1].answer.en = 'Parking is 89 EUR a week.';
    const text = { en: { home: { hero: { lead: 'Rooms from USD 120.' } } } };
    expect(amountFaults(priced, text, []).map((p) => p.path)).toEqual(['faq[0].answer.de', 'faq[1].answer.en', 'TEXT.en.home.hero.lead']);
  });

  it('lets times, distances, counts, phone numbers and addresses pass', () => {
    const text = { en: { lines: ['Breakfast from 7:30.', 'The beach is 2 km away.', 'Cancel 14 days ahead.', 'Reception 24/7.', 'Call +1 555 0100.', '1 Sample Street'] } };
    expect(amountFaults(SAMPLE, text, [])).toEqual([]);
  });
});

describe('every language is complete', () => {
  it('labels, text and legal text exist for exactly the context’s languages', () => {
    expect(sorted(Object.keys(LABELS))).toEqual(sorted(LANGUAGES));
    expect(sorted(Object.keys(TEXT))).toEqual(sorted(LANGUAGES));
    expect(sorted(Object.keys(LEGAL_TEXT))).toEqual(sorted(LANGUAGES));
  });

  it('no language borrows another’s label set: each part’s set is written out in its own language', () => {
    expect(borrowedLabels(LABELS)).toEqual([]);
    const [first] = LANGUAGES;
    const own = LABELS[first ?? ''];
    if (!own) throw new Error('no labels for the default language');
    // a new language's file copied from another's, with only the site's own strings translated
    const copied = { [first!]: own, xx: { ...own, site: { ...own.site, languageName: 'Xx' } } };
    expect(borrowedLabels(copied)).toEqual(
      Object.keys(own)
        .filter((set) => set !== 'site')
        .map((set) => `xx.${set} is ${first}.${set}`),
    );
  });

  it('every room has photos, and every photo key is a room', () => {
    expect(sorted(Object.keys(PHOTO_TABLE.rooms))).toEqual(sorted(HOTEL.rooms.map((room) => room.id)));
    for (const [id, rows] of Object.entries(PHOTO_TABLE.rooms)) expect(rows.length, id).toBeGreaterThan(0);
  });

  it('every photo’s alt holds exactly the context’s languages', () => {
    const rows = [
      ['hero', PHOTO_TABLE.hero] as const,
      ...PHOTO_TABLE.gallery.map((row, i) => [`gallery[${i}]`, row] as const),
      ...Object.entries(PHOTO_TABLE.rooms).flatMap(([id, list]) => list.map((row, i) => [`rooms.${id}[${i}]`, row] as const)),
    ];
    const wrong = rows.filter(([, row]) => sorted(Object.keys(row.alt)).join() !== sorted(LANGUAGES).join()).map(([at]) => at);
    expect(wrong).toEqual([]);
    for (const lang of LANGUAGES) expect(() => photos(lang)).not.toThrow();
  });

  it('maps every room into each language: its text in that language, its beds named, its booking page from the engine', () => {
    for (const lang of LANGUAGES) {
      const rooms = roomsFor(lang);
      expect(rooms.map((room) => room.id)).toEqual(HOTEL.rooms.map((room) => room.id));
      rooms.forEach((room, i) => {
        const source = HOTEL.rooms[i]!;
        expect(room.name).toBe(pick(source.name, lang));
        expect(room.beds).toEqual(source.beds.map((bed) => ({ label: labelsFor(lang).site.beds[bed.type], count: bed.count })));
        expect(room.images.length, room.id).toBeGreaterThan(0);
        expect(room.bookHref).toBe(bookingHref(HOTEL, { room: room.id }) ?? undefined);
      });
    }
  });
});

describe('languages', () => {
  it('a page’s alternates name it in every language, x-default at the default', () => {
    const at = (path: string) => Object.fromEntries(LANGUAGES.map((lang) => [lang, localePath(lang, path)]));
    expect(pageAlternates('/rooms')).toEqual({ languages: at('/rooms'), xDefault: `/${DEFAULT_LANGUAGE}/rooms` });
    expect(pageAlternates('/')).toEqual({ languages: at('/'), xDefault: `/${DEFAULT_LANGUAGE}` });
  });

  it('takes any canonical tag, a region or a script included, and one language alone', () => {
    expect(pageAlternates('/rooms', ['pt-BR', 'en'], 'en')).toEqual({ languages: { 'pt-BR': '/pt-BR/rooms', en: '/en/rooms' }, xDefault: '/en/rooms' });
    expect(pageAlternates('/faq', ['zh-Hant', 'de'], 'de')).toEqual({ languages: { 'zh-Hant': '/zh-Hant/faq', de: '/de/faq' }, xDefault: '/de/faq' });
    expect(pageAlternates('/', ['en'], 'en')).toEqual({ languages: { en: '/en' }, xDefault: '/en' });
  });

  it('reads an address’s language from its first segment, else the default', () => {
    for (const lang of LANGUAGES) expect(languageOfPath(`/${lang}/does-not-exist`)).toBe(lang);
    expect(languageOfPath('/xx/rooms')).toBe(DEFAULT_LANGUAGE);
    expect(languageOfPath('/does-not-exist')).toBe(DEFAULT_LANGUAGE);
    expect(languageOfPath('/')).toBe(DEFAULT_LANGUAGE);
    expect(languageOfPath('/de/does-not-exist', ['en', 'de'], 'en')).toBe('de');
    expect(languageOfPath('/pt-BR/rooms?x=1', ['en', 'pt-BR'], 'en')).toBe('pt-BR');
    expect(languageOfPath('/xx/rooms', ['en', 'de'], 'de')).toBe('de');
    expect(localePath('de', '/')).toBe('/de');
    expect(localePath('pt-BR', '/rooms/garden-twin')).toBe('/pt-BR/rooms/garden-twin');
  });
});

describe('the site’s address', () => {
  it('a context without hotel.website stops the site unless SITE_URL names the address', () => {
    const none = siteCopy();
    delete none.hotel.website;
    const hotel = loadHotelContext(none, CONTEXT_FILE);
    const before = process.env.SITE_URL;
    try {
      delete process.env.SITE_URL;
      expect(() => siteUrl(hotel)).toThrow(/hotel\.website is not set and SITE_URL is empty/);
      process.env.SITE_URL = 'https://samplebay.test/';
      expect(siteUrl(hotel)).toBe('https://samplebay.test');
    } finally {
      if (before === undefined) delete process.env.SITE_URL;
      else process.env.SITE_URL = before;
    }
  });
});

describe('the call to action', () => {
  it('"Book" leads to the hotel’s own booking engine; without one, "Enquire" leads to the contact page', () => {
    const engine = bookingHref(HOTEL);
    for (const lang of LANGUAGES) {
      const l = labelsFor(lang).site;
      expect(ctaFor(lang)).toEqual(
        engine ? { href: engine, label: l.book, variant: 'primary' } : { href: `/${lang}/contact`, label: l.enquire, variant: 'primary' },
      );
    }
  });

  it('with the sample’s engine, "Book" leads to its address as written', () => {
    const sample = loadHotelContext(SAMPLE, 'sample');
    for (const lang of LANGUAGES) {
      expect(ctaFor(lang, sample)).toEqual({ href: 'https://book.example.com/?hotel=123', label: labelsFor(lang).site.book, variant: 'primary' });
    }
  });

  it('without an engine there is no "Book": "Enquire" leads to the contact page in each language, and no room is booked', () => {
    const none = siteCopy();
    delete none.booking.engine;
    const hotel = loadHotelContext(none, CONTEXT_FILE);
    for (const lang of LANGUAGES) {
      expect(ctaFor(lang, hotel)).toEqual({ href: `/${lang}/contact`, label: labelsFor(lang).site.enquire, variant: 'primary' });
      expect(roomsFor(lang, hotel).filter((room) => room.bookHref !== undefined)).toEqual([]);
    }
  });
});
