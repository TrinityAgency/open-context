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

/* The invented shop "Samplework" sells desk lamps and small furniture. The same products and customers, by id, appear in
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

const CUSTOMERS = [
  { id: 'cus-1', name: 'Mira Landgraf', email: 'mira.landgraf@example.com', kind: 'person', since: '2024-03-12', address: 'Mira Landgraf\nLindenstieg 12\n20253 Hamburg' },
  { id: 'cus-2', name: 'Tobias Henke', email: 'tobias.henke@example.com', kind: 'person', since: '2024-05-02', address: 'Tobias Henke\nMühlenkamp 7\n48143 Münster' },
  { id: 'cus-3', name: 'Ilse Verhoeven', email: 'ilse.verhoeven@example.com', kind: 'person', since: '2024-06-19', address: 'Ilse Verhoeven\nKerkstraat 21\n3511 AB Utrecht\nNetherlands' },
  { id: 'cus-4', name: 'Jonas Albrecht', email: 'jonas.albrecht@example.com', kind: 'person', since: '2024-08-30', address: 'Jonas Albrecht\nBirkenallee 3\n01309 Dresden' },
  { id: 'cus-5', name: 'Priya Nandakumar', email: 'priya.nandakumar@example.com', kind: 'person', since: '2024-09-14', address: 'Priya Nandakumar\nGartenweg 18\n70176 Stuttgart' },
  { id: 'cus-6', name: 'Felix Sauer', email: 'felix.sauer@example.com', kind: 'person', since: '2024-11-05', address: 'Felix Sauer\nAm Brunnen 4\n93047 Regensburg' },
  { id: 'cus-7', name: 'Noor Haddad', email: 'noor.haddad@example.com', kind: 'person', since: '2025-01-22', address: 'Noor Haddad\nWiesengrund 9\n28195 Bremen' },
  { id: 'cus-8', name: 'Lukas Brandt', email: 'lukas.brandt@example.com', kind: 'person', since: '2025-02-10', address: 'Lukas Brandt\nSchulterblick 15\n50667 Cologne' },
  { id: 'cus-9', name: 'Elena Marchetti', email: 'elena.marchetti@example.com', kind: 'person', since: '2025-03-28', address: 'Elena Marchetti\nVia dei Tigli 6\n39100 Bolzano\nItaly' },
  { id: 'cus-10', name: 'Hanna Kowalczyk', email: 'hanna.kowalczyk@example.com', kind: 'person', since: '2025-04-17', address: 'Hanna Kowalczyk\nUl. Lipowa 11\n60-001 Poznań\nPoland' },
  { id: 'cus-11', name: 'Oskar Lindqvist', email: 'oskar.lindqvist@example.com', kind: 'person', since: '2025-06-03', address: 'Oskar Lindqvist\nBjörkgatan 8\n411 05 Gothenburg\nSweden' },
  { id: 'cus-12', name: 'Camille Roux', email: 'camille.roux@example.com', kind: 'person', since: '2025-07-21', address: 'Camille Roux\n14 rue des Tilleuls\n67000 Strasbourg\nFrance' },
  { id: 'cus-13', name: 'Daan Visser', email: 'daan.visser@example.com', kind: 'person', since: '2025-09-09', address: 'Daan Visser\nMolenlaan 30\n6811 Arnhem\nNetherlands' },
  { id: 'cus-14', name: 'Sofia Almeida', email: 'sofia.almeida@example.com', kind: 'person', since: '2025-10-26', address: 'Sofia Almeida\nRua das Flores 5\n4050 Porto\nPortugal' },
  { id: 'cus-15', name: 'Ben Thornton', email: 'ben.thornton@example.com', kind: 'person', since: '2026-01-13', address: 'Ben Thornton\nKastanienhof 2\n80331 Munich' },
  { id: 'cus-16', name: 'Yara Becker', email: 'yara.becker@example.com', kind: 'person', since: '2026-03-04', address: 'Yara Becker\nHeideweg 40\n30159 Hanover' },
  { id: 'cus-17', name: 'Birchwood Studio', email: 'orders@birchwood.example.com', kind: 'firm', since: '2024-04-08', address: 'Birchwood Studio\nFabrikhof 3\n10997 Berlin' },
  { id: 'cus-18', name: 'Northfield Architects', email: 'office@northfield.example.com', kind: 'firm', since: '2024-07-15', address: 'Northfield Architects\nHafenstraße 22\n24103 Kiel' },
  { id: 'cus-19', name: 'Quill & Co Accounting', email: 'hello@quillco.example.com', kind: 'firm', since: '2024-10-01', address: 'Quill & Co Accounting\nMarktplatz 5\n99084 Erfurt' },
  { id: 'cus-20', name: 'Harbourlight Dental', email: 'practice@harbourlight.example.com', kind: 'firm', since: '2025-02-24', address: 'Harbourlight Dental\nSpeicherstraße 14\n20457 Hamburg' },
  { id: 'cus-21', name: 'Tidewater Print Shop', email: 'shop@tidewater.example.com', kind: 'firm', since: '2025-05-12', address: 'Tidewater Print Shop\nGerberstraße 9\n04109 Leipzig' },
  { id: 'cus-22', name: 'Greenhouse Coworking', email: 'team@greenhouse.example.com', kind: 'firm', since: '2025-08-18', address: 'Greenhouse Coworking\nAlte Gärtnerei 1\n79098 Freiburg' },
  { id: 'cus-23', name: 'Kestrel Software', email: 'office@kestrel.example.com', kind: 'firm', since: '2025-12-02', address: 'Kestrel Software\nTechnologiepark 7\n44227 Dortmund' },
  { id: 'cus-24', name: 'Alder Legal Partners', email: 'frontdesk@alder.example.com', kind: 'firm', since: '2026-02-16', address: 'Alder Legal Partners\nRatsgasse 2\n55116 Mainz' },
] as const;

const FIRST = ['Anja', 'Bastian', 'Carla', 'Dario', 'Edda', 'Finn', 'Greta', 'Henrik', 'Isa', 'Jari', 'Katja', 'Leon', 'Mina', 'Nils', 'Olga', 'Pia', 'Quentin', 'Rosa', 'Sven', 'Tilda', 'Ulf', 'Vera', 'Willem', 'Xenia', 'Yannick', 'Zora', 'Aaron', 'Bea'] as const;
const LAST = ['Aalto', 'Brenner', 'Castell', 'Dietz', 'Engel', 'Fromm', 'Gruber', 'Hartmann', 'Ivanov', 'Jansen', 'Keller', 'Lorenz', 'Moser', 'Neumann', 'Ostrowski', 'Pohl', 'Quast', 'Rinke', 'Sommer', 'Thiele', 'Unger', 'Voss', 'Wendt', 'Xander', 'Yilmaz', 'Zimmer', 'Arndt', 'Busch'] as const;

type Who = { id: string; name: string; email: string; kind: string; since: string; status: string; address: string };

/** How long ago each of the 28 newer customers joined, in days: steady, a little more of them lately. */
const AGES = [3, 9, 15, 24, 28, 33, 41, 47, 55, 59, 66, 74, 83, 96, 104, 112, 120, 129, 138, 147, 156, 165, 172, 178, 200, 260, 330, 400] as const;

/** The 24 regulars and 28 newer customers, as the customers module holds them (same ids, names, dates). */
function whoIsWho(): Who[] {
  const streets = ['Lindenweg', 'Bahnhofstraße', 'Gartenstraße', 'Schulgasse', 'Am Markt', 'Bergstraße', 'Ringstraße'] as const;
  const towns = ['10115 Berlin', '20095 Hamburg', '80331 Munich', '50667 Cologne', '60311 Frankfurt', '70173 Stuttgart', '04109 Leipzig', '01067 Dresden'] as const;
  const regulars = CUSTOMERS.map((c): Who => ({ id: c.id, name: c.name, email: c.email, kind: c.kind, since: c.since, status: 'active', address: c.address }));
  const newer = FIRST.map((first, index): Who => {
    const last = LAST[(index * 5 + 3) % LAST.length] ?? 'Keller';
    const age = AGES[index] ?? 400;
    return {
      id: `cus-${25 + index}`, name: `${first} ${last}`, email: `${first}.${last}@example.com`.toLowerCase(), kind: 'person',
      since: iso(NOW - age * DAY).slice(0, 10), status: index % 11 === 10 ? 'archived' : 'active',
      address: `${first} ${last}\n${streets[index % streets.length] ?? 'Lindenweg'} ${3 + ((index * 7) % 40)}\n${towns[index % towns.length] ?? '10115 Berlin'}`,
    };
  });
  return [...regulars, ...newer];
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


function makeOrders(): Row[] {
  const rng = seeded(77);
  const people = whoIsWho();
  const firms = people.filter((p) => p.kind === 'firm');
  const rows: Row[] = [];
  for (const piece of makeDays().flatMap((day) => day.pieces)) {
    // A customer who is not there yet, or has been archived, does not order. Big baskets come from firms.
    const date = iso(piece.at).slice(0, 10);
    const eligible = (piece.big ? firms : people).filter((p) => p.since <= date && p.status === 'active');
    const weights = eligible.map((p) => (Number(p.id.slice(4)) <= 24 ? 3 : 1));
    let wanted = rng() * weights.reduce((sum, w) => sum + w, 0);
    let index = 0;
    while (index < eligible.length - 1 && wanted >= (weights[index] ?? 0)) { wanted -= weights[index] ?? 0; index += 1; }
    const who = eligible[index] ?? people[0];
    if (!who) continue;
    const number = String(1001 + rows.length);
    rows.push({
      id: `ord-${number}`, number, customer: who.name, customerId: who.id, items: piece.items, total: piece.total, refunded: piece.refunded,
      payment: piece.payment, fulfilment: piece.fulfilment, channel: piece.channel, placedAt: iso(piece.at), address: who.address,
      carrier: piece.carrier, tracking: piece.tracking, history: piece.history,
    });
  }
  return rows;
}

/** About 1,000 orders over the last 365 days, growing and with quieter weekends, in memory. Pass it as `source` to `orders()`. Its dates end on the day of `now`. */
export function sampleOrders(now = new Date().toISOString()): Source {
  return sampleSource(moveDates(makeOrders(), SAMPLE_NOW, now), { searchKeys: ['number', 'customer'], idPrefix: 'ord-' });
}
