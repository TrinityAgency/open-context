import type { NumberFormat } from '../admin-types';
import type { AdminLabels } from '../labels';

type Place = { locale: string; currency: string; timeZone: string; now: string };

const DAY = 86_400_000;

/** How values read in this admin's language, money and time zone. Dates never read the clock, only `now`. */
export function formats({ locale, currency, timeZone, now }: Place, labels: Pick<AdminLabels, 'today' | 'yesterday' | 'justNow'>) {
  const read = (iso: string): Date => new Date(iso.length === 10 ? `${iso}T12:00:00Z` : iso);
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  // Both digit limits are given for the short forms: with only one, a server and a browser fill in a different other.
  const compact = new Intl.NumberFormat(locale, { notation: 'compact', minimumFractionDigits: 0, maximumFractionDigits: 1 });
  const money = new Intl.NumberFormat(locale, { style: 'currency', currency });
  const moneyShort = new Intl.NumberFormat(locale, { style: 'currency', currency, notation: 'compact', minimumFractionDigits: 0, maximumFractionDigits: 1 });
  const minor = 10 ** (money.resolvedOptions().maximumFractionDigits ?? 2);
  const percent = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 1 });
  const signed = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 1, signDisplay: 'exceptZero' });
  // A bare date ("2026-06-15") is that day everywhere, so it is written without any zone: noon in Greenwich is the next day already in Auckland.
  const dated = (how: Intl.DateTimeFormatOptions): ((iso: string) => string) => {
    const [here, anywhere] = [new Intl.DateTimeFormat(locale, { ...how, timeZone }), new Intl.DateTimeFormat(locale, { ...how, timeZone: 'UTC' })];
    return (iso) => (iso.length === 10 ? anywhere : here).format(read(iso));
  };
  const day = dated({ day: 'numeric', month: 'short', year: 'numeric' });
  const dayShort = dated({ day: 'numeric', month: 'short' });
  const weekday = dated({ weekday: 'long', day: 'numeric', month: 'long' });
  const month = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const time = new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit', timeZone });
  const key = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone });
  const relative = new Intl.RelativeTimeFormat(locale, { numeric: 'auto', style: 'short' });

  const dayKey = (iso: string): string => (iso.length === 10 ? iso : key.format(read(iso)));

  const duration = (seconds: number): string => {
    const s = Math.round(seconds);
    if (s < 60) return `${s} s`;
    if (s < 3600) return `${Math.floor(s / 60)} min ${s % 60 ? `${s % 60} s` : ''}`.trim();
    return `${Math.floor(s / 3600)} h ${Math.round((s % 3600) / 60)} min`;
  };

  return {
    number: (n: number) => number.format(n),
    money: (n: number) => money.format(n / minor),
    percent: (n: number) => percent.format(n),
    /** "+12.5 %" */
    delta: (n: number) => signed.format(n),
    figure(value: number, format: NumberFormat, short = false): string {
      if (format === 'money') return (short ? moneyShort : money).format(value / minor);
      if (format === 'percent') return percent.format(value);
      if (format === 'duration') return duration(value);
      return (short ? compact : number).format(value);
    },
    date: day,
    dateShort: dayShort,
    time: (iso: string) => time.format(read(iso)),
    dateTime: (iso: string) => `${dayShort(iso)}, ${time.format(read(iso))}`,
    month: (yyyyMm: string) => month.format(new Date(`${yyyyMm}-15T12:00:00Z`)),
    /** The calendar day a moment falls on here: "2026-06-15". */
    dayKey,
    /** "Today", "Yesterday", or the weekday and date. */
    dayName(iso: string): string {
      const k = dayKey(iso);
      if (k === dayKey(now)) return labels.today;
      if (k === dayKey(new Date(read(now).getTime() - DAY).toISOString())) return labels.yesterday;
      return weekday(iso);
    },
    /** "5 min ago", "3 days ago"; after a week the date. */
    ago(iso: string): string {
      const ms = read(iso).getTime() - read(now).getTime();
      const abs = Math.abs(ms);
      if (abs < 60_000) return labels.justNow;
      if (abs < 3_600_000) return relative.format(Math.trunc(ms / 60_000), 'minute');
      if (abs < DAY) return relative.format(Math.trunc(ms / 3_600_000), 'hour');
      if (abs < 7 * DAY) return relative.format(Math.trunc(ms / DAY), 'day');
      return day(iso);
    },
  };
}

export type Formats = ReturnType<typeof formats>;
