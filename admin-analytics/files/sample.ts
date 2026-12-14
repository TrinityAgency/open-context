import type { Row, Source, Value } from './admin-types';
import { moveDates, sampleSource } from './sample-source';

/** The day the rows below are written for; they are moved to the day asked for. */
export const SAMPLE_NOW = '2026-06-15T10:30:00Z';

const NOW = Date.parse(SAMPLE_NOW);
const DAY = 86_400_000;

/** A small seeded generator (mulberry32): the same rows on every run, no clock, no Math.random. */
function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const iso = (ms: number): string => new Date(ms).toISOString();

/* The invented shop "Samplework" sells desk lamps and small furniture. The same products, by id, appear in
   every admin module's sample, so the links between modules land on a record. */
const FINISH_CODES = { black: 'BK', white: 'WH', brass: 'BR', sage: 'SG', oak: 'OK', walnut: 'WN', silver: 'SV', grey: 'GY', sand: 'SD' } as const;
type Finish = keyof typeof FINISH_CODES;

const PRODUCTS: readonly { id: string; name: string; sku: string; category: string; price: number; finishes: readonly Finish[] }[] = [
  { id: 'prd-1', name: 'Lumen desk lamp', sku: 'LMP-100', category: 'lamps', price: 4900, finishes: ['black', 'white', 'brass', 'sage'] },
  { id: 'prd-2', name: 'Lumen desk lamp XL', sku: 'LMP-110', category: 'lamps', price: 6900, finishes: ['black', 'white', 'brass'] },
  { id: 'prd-3', name: 'Arc floor lamp', sku: 'LMP-200', category: 'lamps', price: 11900, finishes: ['black', 'brass', 'white'] },
  { id: 'prd-4', name: 'Pebble clip lamp', sku: 'LMP-120', category: 'lamps', price: 2900, finishes: ['black', 'white', 'sage'] },
  { id: 'prd-5', name: 'Monitor riser', sku: 'DSK-210', category: 'desks', price: 4500, finishes: ['oak', 'walnut', 'white'] },
  { id: 'prd-6', name: 'Standing desk 140', sku: 'DSK-140', category: 'desks', price: 39900, finishes: ['oak', 'walnut', 'white', 'black'] },
  { id: 'prd-7', name: 'Folding side table', sku: 'DSK-050', category: 'desks', price: 5900, finishes: ['oak', 'white', 'black'] },
  { id: 'prd-8', name: 'Cable tray', sku: 'ACC-310', category: 'accessories', price: 1900, finishes: ['black', 'white', 'silver'] },
  { id: 'prd-9', name: 'Wall shelf, set of two', sku: 'STO-020', category: 'storage', price: 3400, finishes: ['oak', 'white', 'black'] },
  { id: 'prd-10', name: 'Rolling drawer unit', sku: 'STO-030', category: 'storage', price: 12900, finishes: ['white', 'black', 'sage'] },
  { id: 'prd-11', name: 'Felt desk mat', sku: 'ACC-320', category: 'accessories', price: 2400, finishes: ['grey', 'sage', 'black', 'sand'] },
  { id: 'prd-12', name: 'Aero task chair', sku: 'CHR-300', category: 'seating', price: 18900, finishes: ['black', 'grey', 'sand', 'sage'] },
];

/** What is actually on the shelf: every product in each of its finishes. */
const VARIANTS = PRODUCTS.flatMap((product) =>
  product.finishes.map((finish) => ({
    id: `${product.id}-${finish}`,
    productId: product.id,
    name: `${product.name}, ${finish}`,
    sku: `${product.sku}-${FINISH_CODES[finish]}`,
    category: product.category,
    price: product.price,
  })),
);

/** One item of a list, chosen by a number from 0 up to 1. */
function pick<T>(list: readonly T[], r: number): T {
  const item = list[Math.floor(r * list.length)];
  if (item === undefined) throw new Error('empty list');
  return item;
}

const CHANNELS = ['search', 'direct', 'social', 'email'] as const;
type Channel = (typeof CHANNELS)[number];
/** How the orders spread over the channels, in the order above. */
const SHARE = [0.42, 0.27, 0.19, 0.12] as const;
/** How a day's orders spread over its 24 hours: a quiet night, a lunch peak, an evening peak. */
const HOUR_WEIGHT = [1, 1, 1, 1, 1, 2, 3, 5, 7, 8, 8, 9, 11, 10, 9, 8, 8, 9, 10, 11, 10, 7, 4, 2] as const;
/** What shoppers buy, as weights over the twelve products. */
const POPULARITY = [10, 6, 3, 8, 7, 2, 4, 9, 5, 3, 7, 3] as const;
/** Sunday first: weekends are quieter. */
const WEEK = [0.62, 1.1, 1.12, 1.08, 1.05, 1.0, 0.7] as const;
const CARRIERS = ['Northpost', 'Quickparcel'] as const;
const CHANNEL_NAMES: Record<Channel, string> = { search: 'Search', direct: 'Direct', social: 'Social', email: 'Email' };

type Line = { product: string; sku: string; qty: number; price: number; amount: number };
type Piece = {
  at: number;
  channel: Channel;
  items: Line[];
  total: number;
  big: boolean;
  r: number;
  r2: number;
  payment: string;
  fulfilment: string;
  refunded: number;
  carrier: string;
  tracking: string;
  history: Value[];
};
type Day = { start: number; rate: number; pieces: Piece[] };

/** What an order has brought in: nothing until it is paid, net of what was given back. The same figure in orders and analytics. */
const netOf = (piece: Piece): number => (piece.payment === 'unpaid' ? 0 : piece.total - piece.refunded);

/** The shop's orders of one year, day by day: about four a day now, one and a half a year ago, weekends quieter. */
function makeDays(): Day[] {
  const rng = seeded(1065);
  const today = Math.floor(NOW / DAY) * DAY;
  const weights = POPULARITY.reduce((sum, w) => sum + w, 0);
  const days: Day[] = [];
  let carry = 0;
  for (let d = 0; d < 365; d += 1) {
    const start = today - (364 - d) * DAY;
    const elapsed = d === 364 ? NOW - start : DAY;
    const hours = Math.ceil(elapsed / 3_600_000);
    const hourTotal = HOUR_WEIGHT.slice(0, hours).reduce((sum, w) => sum + w, 0);
    const rate = ((0.94 * (1.5 + (2.5 * d) / 364) * (WEEK[new Date(start).getUTCDay()] ?? 1)) / 0.967) * (0.95 + rng() * 0.1) * (elapsed / DAY);
    carry += rate;
    const count = Math.floor(carry);
    carry -= count;
    const pieces: Piece[] = [];
    for (let k = 0; k < count; k += 1) {
      let target = rng() * hourTotal;
      let hour = 0;
      while (hour < hours - 1 && target >= (HOUR_WEIGHT[hour] ?? 0)) { target -= HOUR_WEIGHT[hour] ?? 0; hour += 1; }
      const at = Math.min(start + hour * 3_600_000 + Math.floor(rng() * 3_600_000), start + elapsed - 1);
      let channelPick = rng();
      let channel: Channel = 'email';
      for (let c = 0; c < CHANNELS.length; c += 1) {
        channelPick -= SHARE[c] ?? 0;
        if (channelPick < 0) { channel = CHANNELS[c] ?? 'email'; break; }
      }
      const items: Line[] = [];
      const lines = 1 + (rng() < 0.3 ? 1 : 0) + (rng() < 0.08 ? 1 : 0);
      for (let l = 0; l < lines; l += 1) {
        let wanted = rng() * weights;
        let index = 0;
        while (index < PRODUCTS.length - 1 && wanted >= (POPULARITY[index] ?? 0)) { wanted -= POPULARITY[index] ?? 0; index += 1; }
        const product = PRODUCTS[index] ?? PRODUCTS[0];
        const finish = pick(product?.finishes ?? [], rng());
        const variant = VARIANTS.find((v) => v.productId === product?.id && v.name.endsWith(`, ${finish}`));
        const qty = rng() < 0.85 || (variant?.price ?? 0) > 8000 ? 1 : rng() < 0.6 ? 2 : 3 + Math.floor(rng() * 4);
        if (variant && !items.some((i) => i.sku === variant.sku)) items.push({ product: variant.name, sku: variant.sku, qty, price: variant.price, amount: variant.price * qty });
      }
      pieces.push({
        at, channel, items, total: items.reduce((sum, i) => sum + i.amount, 0), big: items.some((i) => i.qty >= 3), r: rng(), r2: rng(),
        payment: 'paid', fulfilment: 'delivered', refunded: 0, carrier: '', tracking: '', history: [],
      });
    }
    pieces.sort((a, b) => a.at - b.at);
    days.push({ start, rate, pieces });
  }
  // The state of each order follows its age: this week's are open, older ones are done, a few came back.
  let recent = 0;
  for (const piece of days.flatMap((day) => day.pieces)) {
    const age = (NOW - piece.at) / DAY;
    if (age <= 14) {
      recent += 1;
      if (recent % 8 === 3) piece.payment = 'unpaid';
    }
    if (piece.payment === 'unpaid') piece.fulfilment = 'unfulfilled';
    else if (age <= 2) piece.fulfilment = 'unfulfilled';
    else if (age <= 4) piece.fulfilment = piece.r < 0.5 ? 'unfulfilled' : 'shipped';
    else if (age <= 7) piece.fulfilment = 'shipped';
    else if (piece.r2 < (age < 30 ? 0.035 : 0.02)) { piece.payment = 'refunded'; piece.fulfilment = 'returned'; piece.refunded = piece.total; }
    else if (piece.r2 < 0.07) { piece.payment = 'partlyRefunded'; piece.refunded = Math.round(piece.total / 4 / 100) * 100; }
    const shipped = piece.fulfilment !== 'unfulfilled';
    piece.carrier = shipped ? (CARRIERS[Math.floor(piece.r * 2)] ?? 'Northpost') : '';
    piece.tracking = shipped ? `${piece.carrier === 'Northpost' ? 'NP' : 'QP'}${String(100_000_000 + Math.floor(piece.r2 * 899_999_999))}` : '';
    piece.history = [{ at: iso(piece.at), title: 'Order placed', text: CHANNEL_NAMES[piece.channel], tone: 'neutral' }];
    if (piece.payment !== 'unpaid') piece.history.push({ at: iso(piece.at + 240_000), title: 'Payment received', text: '', tone: 'good' });
    if (shipped) piece.history.push({ at: iso(piece.at + DAY), title: `Shipped with ${piece.carrier}, tracking ${piece.tracking}`, text: '', tone: 'info' });
    if (piece.refunded > 0) piece.history.push({ at: iso(piece.at + 6 * DAY), title: `Refunded ${(piece.refunded / 100).toFixed(2)}`, text: 'Reason: came back', tone: 'warn' });
  }
  return days;
}



/** Orders per session, by channel. */
const RATE = { search: 0.021, direct: 0.034, social: 0.009, email: 0.052 } as const;

/**
 * One row per day for a year, built from the same orders as the orders module: the orders, the revenue (paid, net of
 * refunds) and the products are exactly theirs. The visits follow the orders' rhythm; the carts and the hours are this
 * module's own series. Every part adds up to its whole: the channels to the day's visits, the hours to the visits, the
 * products to the revenue, and each funnel step is at most the one before it.
 */
function makeRows(): Row[] {
  const rng = seeded(31);
  return makeDays().map((day): Row => {
    const orders = { search: 0, direct: 0, social: 0, email: 0 };
    const products: Record<string, number> = {};
    let revenue = 0;
    for (const piece of day.pieces) {
      orders[piece.channel] += 1;
      const net = netOf(piece);
      revenue += net;
      const shares = piece.items.map((item) => Math.floor((net * item.amount) / piece.total));
      shares[0] = (shares[0] ?? 0) + net - shares.reduce((sum, share) => sum + share, 0);
      piece.items.forEach((item, index) => {
        products[item.product] = (products[item.product] ?? 0) + (shares[index] ?? 0);
      });
    }
    const channels = Object.fromEntries(CHANNELS.map((c, index) => [c, Math.max(orders[c] * 12, Math.round(((day.rate * (SHARE[index] ?? 0)) / RATE[c]) * (0.85 + rng() * 0.3)))])) as Record<Channel, number>;
    const sessions = CHANNELS.reduce((sum, c) => sum + channels[c], 0);
    const ordered = CHANNELS.reduce((sum, c) => sum + orders[c], 0);
    // Today is only partly over: nobody visited in the hours to come.
    const open = day.start + DAY > NOW ? Math.ceil((NOW - day.start) / 3_600_000) : 24;
    const weights: number[] = HOUR_WEIGHT.map((w, hour) => (hour < open ? w : 0));
    const total = weights.reduce((sum, w) => sum + w, 0);
    const hours = weights.map((w) => Math.floor((sessions * w) / total));
    hours[open - 1] = (hours[open - 1] ?? 0) + sessions - hours.reduce((sum, h) => sum + h, 0);
    const checkouts = Math.max(ordered, Math.round(ordered * 1.35));
    const carts = Math.max(checkouts, Math.round(checkouts * 1.9));
    const views = Math.min(sessions, Math.max(carts, Math.round(sessions * 0.62)));
    const date = iso(day.start).slice(0, 10);
    // The day's target: what an ordinary day at this pace brings in, a little ahead of what the shop usually reaches.
    const goal = Math.round(day.rate * 10_600);
    return { id: date, date, sessions, channels, orders, revenue, goal, products, hours, views, carts, checkouts };
  });
}

/** 365 days of visits, orders and revenue ending on the day of `now`, one row per day. Pass it as `source` to `analytics()`. */
export function sampleAnalytics(now = new Date().toISOString()): Source {
  return sampleSource(moveDates(makeRows(), SAMPLE_NOW, now), { searchKeys: ['date'], idPrefix: 'day-' });
}
