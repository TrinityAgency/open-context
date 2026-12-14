/** The days of a month view and who stands in which line, with no React in it. Days are "YYYY-MM-DD". */

const DAY = 86_400_000;

/** Where the week does not start on Monday (Unicode CLDR). A table, because not every browser can be asked. */
const SUNDAY = new Set('AG AS BD BR BS BT BW BZ CA CO DM DO ET GT GU HK HN ID IL IN JM JP KE KH KR LA MH MM MO MT MX MZ NI NP PA PE PH PK PR PT PY SA SG SV TH TT TW UM US VE VI WS YE ZA ZW'.split(' '));
const SATURDAY = new Set('AE AF BH DJ DZ EG IQ IR JO KW LY OM QA SD SY'.split(' '));

/** 0 is Sunday. */
export function firstWeekday(locale: string): number {
  const region = new Intl.Locale(locale).maximize().region ?? '';
  return SUNDAY.has(region) ? 0 : SATURDAY.has(region) ? 6 : 1;
}

export const addDays = (day: string, n: number): string => new Date(Date.parse(`${day}T12:00:00Z`) + n * DAY).toISOString().slice(0, 10);

export const daysBetween = (a: string, b: string): number => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / DAY);

export function addMonths(month: string, n: number): string {
  const [year = 0, index = 1] = month.split('-').map(Number);
  return new Date(Date.UTC(year, index - 1 + n, 15)).toISOString().slice(0, 7);
}

/** Whole weeks that cover the month. */
export function weeksOf(month: string, first: number): string[][] {
  const start = `${month}-01`;
  const lead = (new Date(`${start}T12:00:00Z`).getUTCDay() - first + 7) % 7;
  const end = addDays(`${addMonths(month, 1)}-01`, -1);
  const weeks: string[][] = [];
  for (let day = addDays(start, -lead); day <= end; day = addDays(day, 7)) weeks.push(Array.from({ length: 7 }, (_, i) => addDays(day, i)));
  return weeks;
}

export type Span = { from: string; to: string };
export type Placed<T> = { entry: T; /** 0 to 6 */ column: number; width: number; lane: number; /** It goes on before or after this week. */ before: boolean; after: boolean };

/** Puts a week's entries into lines so that none covers another; the long ones on top, where the eye follows them. */
export function placeWeek<T extends Span>(week: readonly string[], entries: readonly T[]): Placed<T>[] {
  const [start, end] = [week[0] ?? '', week[6] ?? ''];
  const ends: number[] = []; // per line: the last column that is taken
  return entries
    .filter((entry) => entry.from <= end && entry.to >= start)
    .sort((a, b) => (a.from < start ? start : a.from).localeCompare(b.from < start ? start : b.from) || daysBetween(b.from, b.to) - daysBetween(a.from, a.to))
    .map((entry) => {
      const column = Math.max(0, daysBetween(start, entry.from));
      const width = Math.min(6, daysBetween(start, entry.to)) - column + 1;
      let lane = ends.findIndex((taken) => taken < column);
      if (lane < 0) lane = ends.length;
      ends[lane] = column + width - 1;
      return { entry, column, width, lane, before: entry.from < start, after: entry.to > end };
    });
}
