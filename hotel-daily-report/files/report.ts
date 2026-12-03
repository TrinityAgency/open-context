import type {
  ArrivalRow,
  ChannelKind,
  DepartureRow,
  HandoverReason,
  HotelContext,
  IsoDate,
  LanguageTag,
  Money,
  Occupancy,
  Review,
  ReviewFlag,
} from './hotel-types';
import { findPaymentData, foldDigits, removePaymentData } from './payment-data';

/** A question handed over to a person and still open; `at` is when it was handed over (ISO 8601, with its offset). */
export type OpenHandover = { at: string; channel: ChannelKind; reason: HandoverReason; summary: string }; // at: ISO 8601
/** A review the owner must act on: `flagged` (with its flag) for management, or `draft-waiting` for an approval. */
export type ReportReview = { review: Review; state: 'flagged' | 'draft-waiting'; flag?: ReviewFlag };
/** A date the hotel must not miss: a licence, an inspection, a release date. */
export type Deadline = { id: string; date: IsoDate; title: string };
/** Everything one morning's report reads. `pms` is null when the hotel has no PMS adapter. */
export type ReportInput = {
  ctx: HotelContext; lang: LanguageTag; date: IsoDate;
  pms: { arrivals: ArrivalRow[]; departures: DepartureRow[]; occupancy: Occupancy } | null;
  handovers: OpenHandover[]; reviews: ReportReview[]; deadlines: Deadline[];
};
export type ReportSectionId =
  | 'handovers' | 'flagged-reviews' | 'deadlines' | 'arrivals' | 'departures' | 'occupancy' | 'reviews';
/** One section: at most 3 lines, and how many more there are (`more`, and `moreText`, the label filled, or null). */
export type ReportSection = { id: ReportSectionId; title: string; lines: string[]; more: number; moreText: string | null };
/** The report: its title, its sections in order, and the `quiet` label on a day with no section (else null). */
export type DailyReport = { title: string; date: IsoDate; lang: LanguageTag; sections: ReportSection[]; quiet: string | null };
export type ReportLabels = {
  title: string; // holds {hotel} and {date}
  sections: Record<ReportSectionId, string>;
  arrival: string; departure: string; balanceDue: string; // line formats with {reservation} {room} {guests} {amount}
  occupancy: string; // holds {occupied} {total} {percent}
  guests: Partial<Record<Intl.LDMLPluralRule, string>> & { other: string }; // "{n} guests", by Intl.PluralRules
  reasons: Record<HandoverReason, string>; flags: Record<ReviewFlag, string>; channels: Record<ChannelKind, string>;
  overdue: string; more: string; quiet: string; // more holds {n}
};

/** The sections, most important first (what needs a person, then the day's rooms, then the drafts). */
const ORDER: ReportSectionId[] = ['handovers', 'flagged-reviews', 'deadlines', 'arrivals', 'departures', 'occupancy', 'reviews'];
/** The lines a section shows; the rest is a count. */
const MAX_LINES = 3;
/** The characters a text from elsewhere (a summary, a review, a title) keeps on its line. */
const MAX_TEXT = 80;
/** How far ahead a deadline is shown, in days. */
const DEADLINE_DAYS = 7;
/** Flagged reviews, most serious first. */
const FLAG_ORDER: ReviewFlag[] = ['safety', 'health', 'discrimination', 'unscreened-language'];
const DAY_MS = 86_400_000;

/** A real calendar day `YYYY-MM-DD` as midnight UTC, or an error naming its path. */
function dayOf(text: string, path: string): Date {
  const m = typeof text === 'string' ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(text) : null;
  const [y, mo, d] = m ? [Number(m[1]), Number(m[2]), Number(m[3])] : [0, 0, 0];
  const date = new Date(Date.UTC(y, mo - 1, d));
  if (!m || date.getUTCFullYear() !== y || date.getUTCMonth() !== mo - 1 || date.getUTCDate() !== d) {
    throw new Error(`${path}: not a calendar day (YYYY-MM-DD)`);
  }
  return date;
}

/** A template with each `{key}` filled; a key the values lack stays as written. */
function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (all, key: string) => (Object.hasOwn(values, key) ? (values[key] ?? all) : all));
}

/** A text from elsewhere on one line: payment data `[removed]` (H3), spaces and breaks as one space, cut to fit. */
function oneLine(text: string): string {
  const clean = findPaymentData(text).length > 0 ? removePaymentData(text) : text;
  const chars = [...clean.replace(/\s+/g, ' ').trim()];
  return chars.length > MAX_TEXT ? `${chars.slice(0, MAX_TEXT - 1).join('').trimEnd()}…` : chars.join('');
}

// a card number that may be mistyped (no Luhn check): starting as a card does, in one run or in groups of 3 digits or
// more split by one space, dot, dash or slash, as cards are written (a date's groups of 1 or 2 digits join none:
// 22.05.2027-25.05.2027), never after a `+` (a phone number) or inside a longer run of digits; 13 to 19 digits in all
const CARD_SHAPED = /(?<![\p{N}+])(?:[3-6]\d|2[2-7])\d*(?:[ ./-]\d{3,})*/gu;
const maskCard = (run: string) => {
  const digits = run.replace(/\D/g, '').length;
  return digits >= 13 && digits <= 19 ? '[removed]' : run;
};

/** A person's text on one line (a summary, a review, a title): as oneLine, with a card-shaped run `[removed]` too. */
function saidLine(text: string): string {
  // the digits of every script as ASCII digits, so a card typed on any keyboard is seen
  const normal = foldDigits(text.normalize('NFKC'));
  const masked = normal.replace(CARD_SHAPED, maskCard);
  return oneLine(masked === normal ? text : masked);
}

// a date and a time with its offset (`Z` or `±hh:mm`), so no server's own time zone moves it
const MOMENT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/;

/** Whether a departure leaves a balance to pay: an amount above zero (zero is settled, below is a credit). */
const isDue = (row: DepartureRow): row is DepartureRow & { balanceDue: Money } => row.balanceDue !== null && row.balanceDue.amount > 0;

/**
 * The owner's morning report for `input.date`, on one screen, most important first: open handovers (oldest first),
 * flagged reviews (most serious first), deadlines (overdue ones first, then those up to 7 days ahead), arrivals,
 * departures (a balance due first), occupancy, and reviews whose reply drafts wait for approval (oldest first).
 * - An empty section is left out; with `pms: null` the three PMS sections are absent, never zero.
 * - A section shows at most 3 lines and counts the rest (`more`, `moreText`); a day with nothing has no section and
 *   carries the `quiet` label.
 * - Numbers, money, percentages and dates are written by `Intl` in `input.lang`; a day is formatted from its calendar
 *   date in UTC, so no time zone moves it, and a handover's time in the hotel's time zone. A room id is written as the
 *   room's name in `lang`, or as the id when the context has none. Payment data in any text from elsewhere is
 *   `[removed]`, and so is a card-shaped run of digits in a summary, a review or a deadline's title (a card number
 *   mistyped); an id is passed on as it is.
 * Throws, naming the field, for a date that is no calendar day, a handover time that is no ISO date and time with its
 * offset, an occupancy of another day than `date`, and a flagged review without its flag.
 */
export function dailyReport(input: ReportInput, labels: ReportLabels): DailyReport {
  const { ctx, lang } = input;
  const today = dayOf(input.date, 'date');
  const horizon = new Date(today.getTime() + DEADLINE_DAYS * DAY_MS).toISOString().slice(0, 10);

  const number = new Intl.NumberFormat(lang);
  const num = (n: number) => number.format(n);
  const plural = new Intl.PluralRules(lang);
  const guests = (n: number) => fill(labels.guests[plural.select(n)] ?? labels.guests.other, { n: num(n) });
  const money = (m: Money) => new Intl.NumberFormat(lang, { style: 'currency', currency: m.currency }).format(m.amount);
  const longDay = new Intl.DateTimeFormat(lang, { dateStyle: 'long', timeZone: 'UTC' });
  const shortDay = new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'short', timeZone: 'UTC' });
  const moment = new Intl.DateTimeFormat(lang, {
    day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: ctx.hotel.timezone,
  });
  const roomName = (id: string) => {
    const room = ctx.rooms.find((r) => r.id === id);
    const name = room && Object.hasOwn(room.name, lang) ? room.name[lang] : undefined;
    return typeof name === 'string' && name.trim() !== '' ? name : oneLine(id);
  };
  const rated = (r: Review) => (r.rating === null ? '' : ` ${num(r.rating)}/${num(r.scale)}`);
  const reviewLine = (r: Review) => `${oneLine(r.source)}${rated(r)}: ${saidLine(r.title ? `${r.title}: ${r.text}` : r.text)}`;

  const handovers = input.handovers
    .map((handover, i) => {
      const at = typeof handover.at === 'string' && MOMENT.test(handover.at) ? Date.parse(handover.at) : Number.NaN;
      if (Number.isNaN(at)) throw new Error(`handovers[${i}].at: not a date and time with its offset (ISO 8601, Z or ±hh:mm)`);
      return { handover, at, i };
    })
    .sort((a, b) => a.at - b.at || a.i - b.i)
    .map(({ handover, at }) =>
      `${moment.format(at)} · ${labels.reasons[handover.reason]} · ${labels.channels[handover.channel]}: ${saidLine(handover.summary)}`,
    );

  const reviews = input.reviews.map((item, i) => ({ item, i }));
  const flagged = reviews
    .filter(({ item }) => item.state === 'flagged')
    .map(({ item, i }) => {
      if (item.flag === undefined || !FLAG_ORDER.includes(item.flag)) throw new Error(`reviews[${i}].flag: missing for a flagged review`);
      return { item, i, rank: FLAG_ORDER.indexOf(item.flag) };
    })
    .sort((a, b) => a.rank - b.rank || a.item.review.date.localeCompare(b.item.review.date) || a.i - b.i)
    .map(({ item }) => `${labels.flags[item.flag ?? 'unscreened-language']} · ${reviewLine(item.review)}`);
  const drafts = reviews
    .filter(({ item }) => item.state === 'draft-waiting')
    .sort((a, b) => a.item.review.date.localeCompare(b.item.review.date) || a.i - b.i)
    .map(({ item }) => reviewLine(item.review));

  const deadlines = input.deadlines
    .map((deadline, i) => {
      dayOf(deadline.date, `deadlines[${i}].date`);
      return { deadline, i };
    })
    .filter(({ deadline }) => deadline.date <= horizon)
    .sort((a, b) => a.deadline.date.localeCompare(b.deadline.date) || a.i - b.i)
    .map(({ deadline }) => {
      const day = shortDay.format(dayOf(deadline.date, 'deadline'));
      const late = deadline.date < input.date ? `, ${labels.overdue}` : '';
      return `${day}${late}: ${saidLine(deadline.title)}`;
    });

  let arrivals: string[] = [];
  let departures: string[] = [];
  let occupancy: string[] = [];
  const pms = input.pms;
  if (pms) {
    if (pms.occupancy.date !== input.date) throw new Error(`pms.occupancy.date: not the report's date (${input.date})`);
    arrivals = pms.arrivals.map((row) =>
      fill(labels.arrival, { reservation: oneLine(row.reservation), room: roomName(row.roomId), guests: guests(row.guests) }),
    );
    departures = pms.departures
      .map((row, i) => ({ row, i, due: isDue(row) }))
      .sort((a, b) => Number(b.due) - Number(a.due) || a.i - b.i)
      .map(({ row }) => {
        const values = { reservation: oneLine(row.reservation), room: roomName(row.roomId), guests: guests(row.guests) };
        return isDue(row) ? fill(labels.balanceDue, { ...values, amount: money(row.balanceDue) }) : fill(labels.departure, values);
      });
    const { occupied, total } = pms.occupancy;
    const share = new Intl.NumberFormat(lang, { style: 'percent' }).format(total > 0 ? occupied / total : 0);
    occupancy = [fill(labels.occupancy, { occupied: num(occupied), total: num(total), percent: share })];
  }

  const lines: Record<ReportSectionId, string[]> = {
    handovers,
    'flagged-reviews': flagged,
    deadlines,
    arrivals,
    departures,
    occupancy,
    reviews: drafts,
  };
  const sections = ORDER.filter((id) => lines[id].length > 0).map((id): ReportSection => {
    const all = lines[id];
    const more = Math.max(0, all.length - MAX_LINES);
    return {
      id,
      title: labels.sections[id],
      lines: all.slice(0, MAX_LINES),
      more,
      moreText: more > 0 ? fill(labels.more, { n: num(more) }) : null,
    };
  });
  return {
    title: fill(labels.title, { hotel: ctx.hotel.name, date: longDay.format(today) }),
    date: input.date,
    lang,
    sections,
    quiet: sections.length === 0 ? labels.quiet : null,
  };
}

/**
 * The report as plain text for a message: the title, a blank line, then each section's title (with its more count)
 * and its lines, a blank line between sections; on a quiet day, the quiet label. At most 36 lines.
 */
export function renderText(report: DailyReport): string {
  const out = [report.title, ''];
  if (report.sections.length === 0) out.push(report.quiet ?? '');
  report.sections.forEach((section, i) => {
    if (i > 0) out.push('');
    out.push(section.moreText ? `${section.title} (${section.moreText})` : section.title);
    for (const line of section.lines) out.push(`- ${line}`);
  });
  return out.join('\n');
}
