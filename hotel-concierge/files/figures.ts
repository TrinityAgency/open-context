import type { LanguageTag } from './hotel-types';
import { findPaymentData, foldDigits } from './payment-data';

/**
 * A figure written in a text, with the key it is compared by:
 * - `time:420` (minutes since midnight: `7 am`, `07:00`, `7.00 Uhr`, `10.30`);
 * - `amount:89.00` (`$89`, `89 USD`, `89,- €`, `89 euros`);
 * - `date:2027-05-02`, or `date:05-02` for a date written without its year (`2 May`, `2. Mai`, `2.5.`);
 * - `number:2` (`1.200` in German is 1200; a phone-like run is its digits: `+1 555 0100` is `number:15550100`);
 * - `link:` the link or email address without a trailing `/` or punctuation.
 */
export type Figure = { kind: 'amount' | 'time' | 'date' | 'number' | 'link'; text: string; key: string };

type Hit = Figure & { index: number };

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The ISO 4217 codes this runtime knows, or any three capitals where it lists none. */
function currencyCodes(): string {
  try {
    const codes = Intl.supportedValuesOf('currency');
    if (codes.length > 0) return codes.join('|');
  } catch {
    // an older runtime without Intl.supportedValuesOf
  }
  return '[A-Z]{3}';
}

const CODES = currencyCodes();
// 1.200,00 · 1,200.00 · 1 200 · 89 · 75.50 (the text is read in its NFKC form, so every space is a plain one)
const NUMBER = String.raw`\d{1,3}(?:[., ']\d{3})+(?:[.,]\d{1,2})?|\d+(?:[.,]\d{1,2})?`;
// a whole price may end in a dash: 89,- € · 25.– CHF
const PRICE = String.raw`(?:${NUMBER})(?:[.,][-–])?`;
// a price before its currency starts a run of digits and group marks only at its start (`1 200 USD`), so groups of
// digits split by spaces with no currency after them are scanned once, not once per group
const PRICE_START = String.raw`(?<![\p{N}.,]|\p{N}[ '])`;
const AMOUNT = new RegExp(
  String.raw`(?:\p{Sc}|(?<![\p{L}\p{N}])(?:${CODES})) ?(${PRICE})(?!\p{N})|${PRICE_START}(${PRICE}) ?(?:\p{Sc}|(?:${CODES})(?![\p{L}\p{N}]))`,
  'gu',
);
const LINK = /(?:https?:\/\/|www\.)[^\s<>"'`]+/giu;
// from the start of a run only, so a long run without an `@` is scanned once, not once per character
const EMAIL = /(?<![\p{L}\p{N}._%+-])[\p{L}\p{N}._%+-]+@[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)+/gu;
// a host without a scheme (`book.example.com/rooms`): labels and a top-level name of two letters or more, so neither
// `e.g.` nor `a.m.` nor `U.S.` is one; chat apps make such a host a link
const HOST = /(?<![\p{L}\p{N}@._%+/-])(?:[\p{L}\p{N}-]+\.)+\p{L}{2,}(?![\p{L}\p{N}-])(?:\/[^\s<>"'`]*)?/gu;
// a day before a date, joined by a dash or one short word (`3–4 May`, `3 to 4 May`, `vom 3. bis 4. Mai`); \u0001
// is where a date was read
const DAY_BEFORE = /(?<![\p{L}\p{N}.,:\u0001])(\d{1,2})(\.?) ?(?:[-–]|\p{L}{1,5})? ?(?=\u0001)/gu;
// a day after a date, joined the same way (`May 3–4`, `2. Mai bis 4.`), and no word after it (`to 4 guests`)
const DAY_AFTER = /(?<=\u0001) ?(?:[-–]|\p{L}{1,5}) ?(\d{1,2})(?![\p{N}]| ?\p{L})/gu;
// a number glued to letters or to a slash (`3rd`, `2km`, `3/4`, `12/29`): kept as written, never a bare number
const GLUED = /(?<![\p{L}\p{N}.,])\d+(?:[.,]\d+)*(?:\p{L}[\p{L}\p{N}]*|(?:\/[\p{L}\p{N}]+)+)/gu;
const ISO_DATE = /(?<![\p{N}-])(\d{4})-(\d{2})-(\d{2})(?![\p{N}])/gu;
const CLOCK = /(?<![\p{N}.,:])(\d{1,2}):(\d{2})(?![\p{N}])/gu;
const DOTTED_TIME = /(?<![\p{N}.,:])(\d{1,2})\.(\d{2})(?![\p{N}]|[.,]\p{N})/gu;
const PLUS_PHONE = /\+\d+(?:[ .-]?\(?\d+\)?)*/gu;
const RUN_PHONE = /(?<![\p{L}\p{N}.,])\d{2,5}(?:[ -]\d{2,5})+(?![\p{N}])/gu;

/** The value of a written price: the last `.` or `,` before one or two digits is the decimal mark. */
function priceValue(text: string): number {
  const bare = text.replace(/[.,][-–]$/, '');
  const decimal = /[.,](\d{1,2})$/.exec(bare);
  const whole = (decimal ? bare.slice(0, decimal.index) : bare).replace(/\D/g, '');
  return Number(`${whole}.${decimal?.[1] ?? '0'}`);
}

type Reading = {
  group: string;
  decimal: string;
  dotted: boolean; // the language writes a numeric date as day.month.year
  months: Map<string, number>; // every written form of a month name, lower case → 1–12
  markers: Map<string, 'am' | 'pm' | 'h24'>; // what may follow an hour: AM, PM, or a 24-hour suffix (`Uhr`)
  currencyWords: RegExp | null;
};

const READINGS = new Map<string, Reading>();
const markerKey = (s: string) => s.normalize('NFKC').toLowerCase().replace(/[.\s]/g, '');

/** How a language writes numbers, dates and times, as the runtime's Intl data has it. */
function readingOf(lang: string, currency: string | undefined): Reading {
  const key = `${lang}|${currency ?? ''}`;
  const cached = READINGS.get(key);
  if (cached) return cached;
  const reading: Reading = { group: ',', decimal: '.', dotted: false, months: new Map(), markers: new Map(), currencyWords: null };
  try {
    const parts = new Intl.NumberFormat(lang).formatToParts(12345.6);
    reading.group = (parts.find((p) => p.type === 'group')?.value ?? ',').normalize('NFKC');
    reading.decimal = (parts.find((p) => p.type === 'decimal')?.value ?? '.').normalize('NFKC');
    const numeric = new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'UTC' })
      .formatToParts(new Date(Date.UTC(2027, 4, 2)));
    reading.dotted = numeric[0]?.type === 'day' && numeric[1]?.value.trim() === '.';
    for (let month = 0; month < 12; month++) {
      const day = new Date(Date.UTC(2027, month, 15));
      for (const options of [{ month: 'long' }, { month: 'short' }, { day: 'numeric', month: 'long' }, { day: 'numeric', month: 'short' }] as const) {
        const name = new Intl.DateTimeFormat(lang, { ...options, timeZone: 'UTC' }).formatToParts(day).find((p) => p.type === 'month')?.value;
        const form = name?.normalize('NFKC').toLowerCase().replace(/\.$/, '');
        if (form && !/\d/.test(form)) reading.months.set(form, month + 1);
      }
    }
    for (const [hour, period] of [[7, 'am'], [19, 'pm']] as const) {
      const at = new Date(Date.UTC(2027, 0, 1, hour));
      const value = new Intl.DateTimeFormat(lang, { hour: 'numeric', hour12: true, timeZone: 'UTC' })
        .formatToParts(at)
        .find((p) => p.type === 'dayPeriod')?.value;
      if (value) reading.markers.set(markerKey(value), period);
    }
    const suffix = new Intl.DateTimeFormat(lang, { hour: 'numeric', hourCycle: 'h23', timeZone: 'UTC' })
      .formatToParts(new Date(Date.UTC(2027, 0, 1, 7)))
      .filter((p) => p.type === 'literal')
      .map((p) => p.value)
      .join('');
    if (markerKey(suffix) !== '') reading.markers.set(markerKey(suffix), 'h24');
    if (currency) {
      const names = new Set<string>([currency]);
      const display = new Intl.DisplayNames([lang], { type: 'currency' }).of(currency);
      const plural = new Intl.NumberFormat(lang, { style: 'currency', currency, currencyDisplay: 'name' })
        .formatToParts(2)
        .find((p) => p.type === 'currency')?.value;
      for (const name of [display, plural]) {
        if (!name) continue;
        names.add(name.normalize('NFKC'));
        const last = name.normalize('NFKC').split(/[\s-]+/).pop();
        if (last && last.length >= 3) names.add(last);
      }
      const alternatives = [...names].sort((a, b) => b.length - a.length).map(escape).join('|');
      reading.currencyWords = new RegExp(String.raw`${PRICE_START}(${PRICE}) ?(?:${alternatives})(?![\p{L}\p{N}])`, 'giu');
    }
  } catch {
    // a language the runtime does not know: plain digits, ISO dates and clock times only
  }
  READINGS.set(key, reading);
  return reading;
}

function realDay(year: number | null, month: number, day: number): boolean {
  if (month < 1 || month > 12 || day < 1) return false;
  const date = new Date(Date.UTC(year ?? 2028, month - 1, day)); // 2028: a leap year, so 29 February stands alone
  return date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

const two = (n: number) => String(n).padStart(2, '0');

function dateKey(year: number | null, month: number, day: number): string {
  return year === null ? `date:${two(month)}-${two(day)}` : `date:${year}-${two(month)}-${two(day)}`;
}

/**
 * Every figure written in a text, in text order: links (and email addresses), amounts, dates, times and numbers, as
 * `options.lang` writes them (its grouping and decimal marks, its month names, its hour suffix) and, given the
 * hotel's currency, that currency's names in the language; digits of any script are read as digits, and a figure's
 * `text` holds them as ASCII digits. Each part of the text is read once: a link's own digits
 * are no numbers, a date's no numbers. Payment data is no figure: it is skipped here, and `checkAnswer` refuses it
 * on its own. Number words ("two") are not read.
 */
export function readFigures(text: string, options: { lang: LanguageTag; currency?: string }): Figure[] {
  const reading = readingOf(options.lang, options.currency);
  // the digits of every script as ASCII digits: a figure typed on any keyboard is read (`٩:٣٠` is 9:30)
  let rest = foldDigits(text.normalize('NFKC'));
  const hits: Hit[] = [];
  // what a pass has read, blanked in one rebuild at the pass's end (ranges in text order, never overlapping); a date
  // is blanked with \u0001, so a day beside it can be read as a day of the same month
  const blank = (ranges: readonly (readonly [number, number])[], mark = '\u0000') => {
    let out = '';
    let at = 0;
    for (const [index, length] of ranges) {
      out += rest.slice(at, index) + mark.repeat(length);
      at = index + length;
    }
    rest = out + rest.slice(at);
  };
  const take = (pattern: RegExp, read: (m: RegExpExecArray) => Figure | null, mark = '\u0000') => {
    const ranges: [number, number][] = [];
    for (const m of rest.matchAll(pattern)) {
      const figure = read(m);
      if (figure === null) continue;
      hits.push({ ...figure, index: m.index });
      ranges.push([m.index, figure.text.length]);
    }
    blank(ranges, mark);
  };

  // links and email addresses, without what ends a sentence
  const links: [number, number][] = [];
  for (const m of rest.matchAll(LINK)) {
    const link = m[0].replace(/[.,;:!?)\]}]+$/, '').replace(/\/$/, '');
    hits.push({ kind: 'link', text: link, key: `link:${link}`, index: m.index });
    links.push([m.index, link.length]); // a link's own digits are no numbers
  }
  blank(links);
  take(EMAIL, (m) => ({ kind: 'link', text: m[0], key: `link:${m[0].toLowerCase()}` }));
  take(HOST, (m) => {
    const host = m[0].replace(/[.,;:!?)\]}]+$/, '').replace(/\/$/, '');
    return { kind: 'link', text: host, key: `link:${host}` };
  });

  // payment data: no figure, and none of its digits read again
  const payment: [number, number][] = [];
  let from = 0;
  for (const hit of findPaymentData(rest)) {
    const index = rest.indexOf(hit, from);
    if (index < 0) continue;
    payment.push([index, hit.length]);
    from = index + hit.length;
  }
  blank(payment);

  // amounts: a symbol or a code, or the currency's names in the language
  take(AMOUNT, (m) => ({ kind: 'amount', text: m[0], key: `amount:${priceValue(m[1] ?? m[2] ?? '').toFixed(2)}` }));
  if (reading.currencyWords) {
    take(reading.currencyWords, (m) => ({ kind: 'amount', text: m[0], key: `amount:${priceValue(m[1] ?? '').toFixed(2)}` }));
  }

  // dates: ISO; day.month(.year) where the language writes dates so; a day and a month name, either way round
  take(
    ISO_DATE,
    (m) => {
      const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
      return realDay(y, mo, d) ? { kind: 'date', text: m[0], key: dateKey(y, mo, d) } : null;
    },
    '\u0001',
  );
  if (reading.dotted) {
    take(
      /(?<![\p{N}.,])(\d{1,2})\.(\d{1,2})\.(\d{4})?(?![\p{N}])/gu,
      (m) => {
        const year = m[3] ? Number(m[3]) : null;
        const [d, mo] = [Number(m[1]), Number(m[2])];
        return realDay(year, mo, d) ? { kind: 'date', text: m[0], key: dateKey(year, mo, d) } : null;
      },
      '\u0001',
    );
  }
  if (reading.months.size > 0) {
    const names = [...reading.months.keys()].sort((a, b) => b.length - a.length).map(escape).join('|');
    const dayFirst = new RegExp(String.raw`(?<![\p{N}.,])(\d{1,2})\.? ?(${names})\.?(?:,? (\d{4}))?(?![\p{L}\p{N}])`, 'giu');
    const monthFirst = new RegExp(String.raw`(?<![\p{L}])(${names})\.? (\d{1,2})(?:,? (\d{4}))?(?![\p{L}\p{N}])`, 'giu');
    const date = (day: string, name: string, year: string | undefined, written: string): Figure | null => {
      const month = reading.months.get(name.toLowerCase()) ?? 0;
      const y = year ? Number(year) : null;
      return realDay(y, month, Number(day)) ? { kind: 'date', text: written, key: dateKey(y, month, Number(day)) } : null;
    };
    take(dayFirst, (m) => date(m[1] ?? '', m[2] ?? '', m[3], m[0]), '\u0001');
    take(monthFirst, (m) => date(m[2] ?? '', m[1] ?? '', m[3], m[0]), '\u0001');
  }

  // a range's other day, before or after a date read above: a day of the same month and year
  const dates = hits.filter((hit) => hit.kind === 'date');
  const monthOf = (key: string | undefined) => {
    const parts = (key ?? '').slice('date:'.length).split('-').map(Number);
    return parts.length === 3 ? { year: parts[0] ?? null, month: parts[1] ?? 0 } : { year: null, month: parts[0] ?? 0 };
  };
  const starts = new Map(dates.map((hit) => [hit.index, hit.key]));
  const ends = new Map(dates.map((hit) => [hit.index + hit.text.length, hit.key]));
  const days: [number, number][] = [];
  const day = (index: number, written: string, key: string | undefined) => {
    if (key === undefined) return;
    const { year, month } = monthOf(key);
    const d = Number.parseInt(written, 10);
    if (!realDay(year, month, d)) return;
    if (days.some(([at, length]) => index < at + length && at < index + written.length)) return;
    hits.push({ kind: 'date', text: written, key: dateKey(year, month, d), index });
    days.push([index, written.length]);
  };
  for (const m of rest.matchAll(DAY_BEFORE)) day(m.index, `${m[1]}${m[2]}`, starts.get(m.index + m[0].length));
  for (const m of rest.matchAll(DAY_AFTER)) {
    const written = m[1] ?? '';
    day(m.index + m[0].length - written.length, written, ends.get(m.index));
  }
  blank(days.sort((a, b) => a[0] - b[0]));

  // times: an hour with AM, PM or the language's hour suffix; then H:MM; then H.MM
  take(/(?<![\p{N}.,:])(\d{1,2})(?:[:.](\d{2}))? ?(\p{L}(?:\p{L}|\.(?=\p{L}))*\.?)/gu, (m) => {
    const marker = m[3] ?? '';
    const period = reading.markers.get(markerKey(marker));
    const [h, min] = [Number(m[1]), Number(m[2] ?? '0')];
    if (period === undefined || min > 59) return null;
    if (period === 'h24' ? h > 23 : h < 1 || h > 12) return null;
    const hour = period === 'pm' ? (h % 12) + 12 : period === 'am' ? h % 12 : h;
    // a full stop after `am` or `Uhr` ends the sentence; the dots of `a.m.` are the marker's own
    const text = marker.endsWith('.') && !marker.slice(0, -1).includes('.') ? m[0].slice(0, -1) : m[0];
    return { kind: 'time', text, key: `time:${hour * 60 + min}` };
  });
  for (const pattern of [CLOCK, DOTTED_TIME]) {
    take(pattern, (m) => {
      const [h, min] = [Number(m[1]), Number(m[2])];
      return h <= 23 && min <= 59 ? { kind: 'time', text: m[0], key: `time:${h * 60 + min}` } : null;
    });
  }

  // phone-like runs, as their digits; then numbers, by the language's marks
  for (const pattern of [PLUS_PHONE, RUN_PHONE]) {
    take(pattern, (m) => {
      const digits = m[0].replace(/\D/g, '');
      return digits.length >= 7 ? { kind: 'number', text: m[0], key: `number:${digits}` } : null;
    });
  }
  take(GLUED, (m) => ({ kind: 'number', text: m[0], key: `number:${m[0].toLowerCase()}` }));
  const g = escape(reading.group);
  const d = escape(reading.decimal);
  const NUMBERS = new RegExp(String.raw`(?<![\p{L}\p{N}])(?:\d{1,3}(?:${g}\d{3})+(?:${d}\d+)?|\d+(?:${d}\d+)?)(?![\p{N}])`, 'gu');
  take(NUMBERS, (m) => {
    const value = Number(m[0].split(reading.group).join('').replace(reading.decimal, '.'));
    return Number.isFinite(value) ? { kind: 'number', text: m[0], key: `number:${value}` } : null;
  });

  return hits.sort((a, b) => a.index - b.index).map((hit) => ({ kind: hit.kind, text: hit.text, key: hit.key }));
}
