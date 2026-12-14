import {
  defineModule,
  type AdminModule,
  type Context,
  type Panel,
  type PanelData,
  type Range,
  type Row,
  type Source,
  type Value,
} from './admin-types';
import { ANALYTICS_LABELS, type AnalyticsLabels } from './labels';
import { sampleAnalytics } from './sample';

export type AnalyticsOptions = {
  /**
   * One row per day, oldest first, with the fields listed in README.md. Default: a sample year, so a first look needs
   * nothing. Pass your own to show your own numbers.
   */
  source?: Source;
  /** Replace single texts; the rest stay English. */
  labels?: Partial<AnalyticsLabels>;
  /** Revenue wanted per 30 days, in minor units: the meter's full mark when the rows carry no daily `goal`. Default 1 500 000. */
  monthlyGoal?: number;
};

const CHANNELS = ['search', 'direct', 'social', 'email'] as const;
type Channel = (typeof CHANNELS)[number];

type Day = {
  time: number;
  sessions: number;
  orders: Record<Channel, number>;
  channels: Record<Channel, number>;
  revenue: number;
  /** What the day was meant to bring in; 0 when the rows carry no target. */
  goal: number;
  hours: readonly number[];
  views: number;
  carts: number;
  checkouts: number;
  products: Readonly<Record<string, number>>;
};

const DAY = 86_400_000;
const SPAN: Record<Range, number> = { '7d': 7, '30d': 30, '90d': 90, '12m': 365 };
/** How many points a range is drawn with: days up to a month, then groups of days. */
const POINTS: Record<Range, number> = { '7d': 7, '30d': 30, '90d': 15, '12m': 12 };

const num = (value: Value | undefined): number => (typeof value === 'number' ? value : 0);
const record = (value: Value | undefined): { readonly [key: string]: Value } =>
  typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as { readonly [key: string]: Value }) : {};
const perChannel = (value: Value | undefined): Record<Channel, number> => {
  const found = record(value);
  return { search: num(found.search), direct: num(found.direct), social: num(found.social), email: num(found.email) };
};

function toDay(row: Row): Day {
  const products: Record<string, number> = {};
  for (const [name, cents] of Object.entries(record(row.products))) products[name] = num(cents);
  return {
    time: Date.parse(typeof row.date === 'string' ? row.date : ''),
    sessions: num(row.sessions),
    orders: perChannel(row.orders),
    channels: perChannel(row.channels),
    revenue: num(row.revenue),
    goal: num(row.goal),
    hours: Array.isArray(row.hours) ? row.hours.map(num) : [],
    views: num(row.views),
    carts: num(row.carts),
    checkouts: num(row.checkouts),
    products,
  };
}

async function loadDays(source: Source): Promise<Day[]> {
  const rows: Row[] = [];
  for (let page = 1; ; page += 1) {
    const got = await source.list({ page, size: 500, sort: { key: 'date', dir: 'asc' } });
    rows.push(...got.rows);
    if (got.rows.length === 0 || rows.length >= got.total) break;
  }
  return rows.map(toDay);
}

const sum = (values: readonly number[]): number => values.reduce((total, value) => total + value, 0);
const ordersOf = (day: Day): number => sum(CHANNELS.map((channel) => day.orders[channel]));
const ratio = (now: number, before: number): { delta?: number } => (before === 0 ? {} : { delta: (now - before) / before });

export function analytics(options: AnalyticsOptions = {}): AdminModule {
  const L: AnalyticsLabels = { ...ANALYTICS_LABELS, ...options.labels };
  const source = options.source ?? sampleAnalytics();
  const goal = options.monthlyGoal ?? 1_500_000;
  const channelLabel: Record<Channel, string> = { search: L.channelSearch, direct: L.channelDirect, social: L.channelSocial, email: L.channelEmail };

  /** The days of the period that ends today, and of the one before it. `end` is midnight of today. */
  async function periods(now: string, range: Range) {
    const days = await loadDays(source);
    const end = Date.parse(`${now.slice(0, 10)}T00:00:00Z`);
    const span = SPAN[range] * DAY;
    const inside = (from: number, to: number): Day[] => days.filter((day) => day.time > from && day.time <= to);
    return { current: inside(end - span, end), before: inside(end - 2 * span, end - span), start: end - span, span };
  }

  /** Add up one figure per point of the range. */
  const bucket = (range: Range, days: readonly Day[], start: number, pick: (day: Day) => number): number[] => {
    const count = POINTS[range];
    const out = Array<number>(count).fill(0);
    for (const day of days) {
      const index = Math.min(count - 1, Math.max(0, Math.floor(((day.time - start - DAY) / (SPAN[range] * DAY)) * count)));
      out[index] = (out[index] ?? 0) + pick(day);
    }
    return out;
  };
  /** Dates and money as the admin writes them: the language and currency of the context. */
  const formats = (ctx: Context) => {
    const dateFormat = new Intl.DateTimeFormat(ctx.locale, { month: 'short', day: 'numeric', timeZone: 'UTC' });
    return {
      dates: (range: Range, start: number): string[] =>
        Array.from({ length: POINTS[range] }, (_, index) => dateFormat.format(new Date(start + DAY + Math.floor((index * SPAN[range]) / POINTS[range]) * DAY))),
      weekday: new Intl.DateTimeFormat(ctx.locale, { weekday: 'short', timeZone: 'UTC' }),
      money: new Intl.NumberFormat(ctx.locale, { style: 'currency', currency: ctx.currency }),
    };
  };

  const panel = (id: string, title: string, size: Panel['size'], load: (days: Day[], before: Day[], range: Range, start: number, f: ReturnType<typeof formats>) => PanelData): Panel => ({
    id, title, size,
    async load(ctx): Promise<PanelData> {
      const { current, before, start } = await periods(ctx.now, ctx.range);
      return load(current, before, ctx.range, start, formats(ctx));
    },
  });

  const panels: Panel[] = [
    panel('sessions', L.panelSessions, 's', (now, before, range, start) => {
      const value = sum(now.map((d) => d.sessions));
      return { kind: 'stat', value, format: 'number', ...ratio(value, sum(before.map((d) => d.sessions))), compare: L.comparePrevious, goodWhen: 'up', spark: bucket(range, now, start, (d) => d.sessions) };
    }),
    panel('revenue', L.panelRevenue, 's', (now, before, range, start) => {
      const value = sum(now.map((d) => d.revenue));
      return { kind: 'stat', value, format: 'money', ...ratio(value, sum(before.map((d) => d.revenue))), compare: L.comparePrevious, goodWhen: 'up', spark: bucket(range, now, start, (d) => d.revenue) };
    }),
    panel('orders', L.panelOrders, 's', (now, before, range, start) => {
      const value = sum(now.map(ordersOf));
      return { kind: 'stat', value, format: 'number', ...ratio(value, sum(before.map(ordersOf))), compare: L.comparePrevious, goodWhen: 'up', spark: bucket(range, now, start, ordersOf) };
    }),
    panel('conversion', L.panelConversion, 's', (now, before, range, start) => {
      const rate = (days: readonly Day[]): number => (sum(days.map((d) => d.sessions)) === 0 ? 0 : sum(days.map(ordersOf)) / sum(days.map((d) => d.sessions)));
      const orders = bucket(range, now, start, ordersOf);
      const sessions = bucket(range, now, start, (d) => d.sessions);
      return {
        kind: 'stat', value: rate(now), format: 'percent', ...ratio(rate(now), rate(before)), compare: L.comparePrevious, goodWhen: 'up',
        spark: orders.map((count, index) => ((sessions[index] ?? 0) === 0 ? 0 : count / (sessions[index] ?? 1))),
      };
    }),
    panel('traffic', L.panelTraffic, 'xl', (now, before, range, start, f) => ({
      kind: 'area', labels: f.dates(range, start), format: 'number',
      series: [
        { id: 'this', label: L.seriesThis, values: bucket(range, now, start, (d) => d.sessions) },
        { id: 'previous', label: L.seriesPrevious, values: bucket(range, before, start - SPAN[range] * DAY, (d) => d.sessions) },
      ],
    })),
    panel('goal', L.panelGoal, 'm', (now, _before, range, _start, f) => {
      // The rows carry a target for each day; without one, the monthly goal is spread over the range.
      const wanted = sum(now.map((d) => d.goal));
      const max = wanted > 0 ? wanted : Math.round((goal * SPAN[range]) / 30);
      const value = sum(now.map((d) => d.revenue));
      return { kind: 'meter', value, max, format: 'money', note: value >= max ? L.goalReached : L.goalNote(f.money.format((max - value) / 100)) };
    }),
    panel('orders-by-channel', L.panelOrdersByChannel, 'l', (now, _before, range, start, f) => ({
      kind: 'bars', stacked: true, labels: f.dates(range, start), format: 'number',
      series: CHANNELS.map((channel) => ({ id: channel, label: channelLabel[channel], values: bucket(range, now, start, (d) => d.orders[channel]) })),
    })),
    panel('per-order', L.panelPerOrder, 'l', (now, _before, range, start, f) => {
      const revenue = bucket(range, now, start, (d) => d.revenue);
      const orders = bucket(range, now, start, ordersOf);
      return {
        kind: 'line', labels: f.dates(range, start), format: 'money',
        series: [{ id: 'per-order', label: L.seriesPerOrder, values: revenue.map((cents, index) => ((orders[index] ?? 0) === 0 ? 0 : Math.round(cents / (orders[index] ?? 1)))) }],
      };
    }),
    panel('heat', L.panelHeat, 'xl', (now, _before, _range, _start, f) => {
      // Monday first: the weekday of a date is 0 for Sunday.
      const grid = Array.from({ length: 7 }, () => Array<number>(24).fill(0));
      for (const day of now) {
        const row = grid[(new Date(day.time).getUTCDay() + 6) % 7];
        day.hours.forEach((count, hour) => {
          if (row && hour < 24) row[hour] = (row[hour] ?? 0) + count;
        });
      }
      const monday = Date.UTC(2024, 0, 1);
      return {
        kind: 'heat', format: 'number', values: grid,
        rows: Array.from({ length: 7 }, (_, index) => f.weekday.format(new Date(monday + index * DAY))),
        cols: Array.from({ length: 24 }, (_, hour) => String(hour).padStart(2, '0')),
      };
    }),
    panel('funnel', L.panelFunnel, 'm', (now) => ({
      kind: 'funnel',
      steps: [
        { label: L.stepVisits, value: sum(now.map((d) => d.sessions)) },
        { label: L.stepViews, value: sum(now.map((d) => d.views)) },
        { label: L.stepCarts, value: sum(now.map((d) => d.carts)) },
        { label: L.stepCheckout, value: sum(now.map((d) => d.checkouts)) },
        { label: L.stepOrders, value: sum(now.map(ordersOf)) },
      ],
    })),
    panel('split', L.panelSplit, 'm', (now) => ({
      kind: 'split', format: 'number',
      items: CHANNELS.map((channel) => ({ label: channelLabel[channel], value: sum(now.map((d) => d.channels[channel])) })),
    })),
    panel('products', L.panelProducts, 'xl', (now) => {
      const byName = new Map<string, number>();
      for (const day of now) for (const [name, cents] of Object.entries(day.products)) byName.set(name, (byName.get(name) ?? 0) + cents);
      const ranked = [...byName.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
      const top = ranked.slice(0, 6);
      const rest = sum(ranked.slice(6).map(([, cents]) => cents));
      return { kind: 'rank', format: 'money', items: [...top.map(([label, value]) => ({ label, value })), ...(rest > 0 ? [{ label: L.everythingElse, value: rest }] : [])] };
    }),
  ];

  return defineModule({
    id: 'analytics',
    title: L.title,
    icon: 'trend',
    group: L.group,
    text: L.text,
    access: { read: 'analytics.read', permissions: [{ id: 'analytics.read', label: L.permRead }] },
    pages: [{ view: 'metrics', path: '', title: L.pageTitle, text: L.pageText, ranges: ['7d', '30d', '90d', '12m'], panels }],
  });
}
