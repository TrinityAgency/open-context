import type { Row, Source } from './admin-types';
import { moveDates, sampleSource } from './sample-source';

/** The moment the sample world stands at. Every sample date lies in the 90 days before it. */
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


const CUSTOMERS = [
  { id: 'cus-1', name: 'Mira Landgraf', email: 'mira.landgraf@example.com', kind: 'person', since: '2024-03-12' },
  { id: 'cus-2', name: 'Tobias Henke', email: 'tobias.henke@example.com', kind: 'person', since: '2024-05-02' },
  { id: 'cus-3', name: 'Ilse Verhoeven', email: 'ilse.verhoeven@example.com', kind: 'person', since: '2024-06-19' },
  { id: 'cus-4', name: 'Jonas Albrecht', email: 'jonas.albrecht@example.com', kind: 'person', since: '2024-08-30' },
  { id: 'cus-5', name: 'Priya Nandakumar', email: 'priya.nandakumar@example.com', kind: 'person', since: '2024-09-14' },
  { id: 'cus-6', name: 'Felix Sauer', email: 'felix.sauer@example.com', kind: 'person', since: '2024-11-05' },
  { id: 'cus-7', name: 'Noor Haddad', email: 'noor.haddad@example.com', kind: 'person', since: '2025-01-22' },
  { id: 'cus-8', name: 'Lukas Brandt', email: 'lukas.brandt@example.com', kind: 'person', since: '2025-02-10' },
  { id: 'cus-9', name: 'Elena Marchetti', email: 'elena.marchetti@example.com', kind: 'person', since: '2025-03-28' },
  { id: 'cus-10', name: 'Hanna Kowalczyk', email: 'hanna.kowalczyk@example.com', kind: 'person', since: '2025-04-17' },
  { id: 'cus-11', name: 'Oskar Lindqvist', email: 'oskar.lindqvist@example.com', kind: 'person', since: '2025-06-03' },
  { id: 'cus-12', name: 'Camille Roux', email: 'camille.roux@example.com', kind: 'person', since: '2025-07-21' },
  { id: 'cus-13', name: 'Daan Visser', email: 'daan.visser@example.com', kind: 'person', since: '2025-09-09' },
  { id: 'cus-14', name: 'Sofia Almeida', email: 'sofia.almeida@example.com', kind: 'person', since: '2025-10-26' },
  { id: 'cus-15', name: 'Ben Thornton', email: 'ben.thornton@example.com', kind: 'person', since: '2026-01-13' },
  { id: 'cus-16', name: 'Yara Becker', email: 'yara.becker@example.com', kind: 'person', since: '2026-03-04' },
  { id: 'cus-17', name: 'Birchwood Studio', email: 'orders@birchwood.example.com', kind: 'firm', since: '2024-04-08' },
  { id: 'cus-18', name: 'Northfield Architects', email: 'office@northfield.example.com', kind: 'firm', since: '2024-07-15' },
  { id: 'cus-19', name: 'Quill & Co Accounting', email: 'hello@quillco.example.com', kind: 'firm', since: '2024-10-01' },
  { id: 'cus-20', name: 'Harbourlight Dental', email: 'practice@harbourlight.example.com', kind: 'firm', since: '2025-02-24' },
  { id: 'cus-21', name: 'Tidewater Print Shop', email: 'shop@tidewater.example.com', kind: 'firm', since: '2025-05-12' },
  { id: 'cus-22', name: 'Greenhouse Coworking', email: 'team@greenhouse.example.com', kind: 'firm', since: '2025-08-18' },
  { id: 'cus-23', name: 'Kestrel Software', email: 'office@kestrel.example.com', kind: 'firm', since: '2025-12-02' },
  { id: 'cus-24', name: 'Alder Legal Partners', email: 'frontdesk@alder.example.com', kind: 'firm', since: '2026-02-16' },
] as const;


/** One item of a list, chosen by a number from 0 up to 1. */
function pick<T>(list: readonly T[], r: number): T {
  const item = list[Math.floor(r * list.length)];
  if (item === undefined) throw new Error('empty list');
  return item;
}

const FIRST = ['Anja', 'Bastian', 'Carla', 'Dario', 'Edda', 'Finn', 'Greta', 'Henrik', 'Isa', 'Jari', 'Katja', 'Leon', 'Mina', 'Nils', 'Olga', 'Pia', 'Quentin', 'Rosa', 'Sven', 'Tilda', 'Ulf', 'Vera', 'Willem', 'Xenia', 'Yannick', 'Zora', 'Aaron', 'Bea'] as const;
const LAST = ['Aalto', 'Brenner', 'Castell', 'Dietz', 'Engel', 'Fromm', 'Gruber', 'Hartmann', 'Ivanov', 'Jansen', 'Keller', 'Lorenz', 'Moser', 'Neumann', 'Ostrowski', 'Pohl', 'Quast', 'Rinke', 'Sommer', 'Thiele', 'Unger', 'Voss', 'Wendt', 'Xander', 'Yilmaz', 'Zimmer', 'Arndt', 'Busch'] as const;

type Who = { id: string; name: string; email: string; kind: string; since: string; status: string};

/** How long ago each of the 28 newer customers joined, in days: steady, a little more of them lately. */
const AGES = [3, 9, 15, 24, 28, 33, 41, 47, 55, 59, 66, 74, 83, 96, 104, 112, 120, 129, 138, 147, 156, 165, 172, 178, 200, 260, 330, 400] as const;

/** The 24 regulars and 28 newer customers, as the customers module holds them (same ids, names, dates). */
function whoIsWho(): Who[] {
  const regulars = CUSTOMERS.map((c): Who => ({ id: c.id, name: c.name, email: c.email, kind: c.kind, since: c.since, status: 'active' }));
  const newer = FIRST.map((first, index): Who => {
    const last = LAST[(index * 5 + 3) % LAST.length] ?? 'Keller';
    const age = AGES[index] ?? 400;
    return {
      id: `cus-${25 + index}`, name: `${first} ${last}`, email: `${first}.${last}@example.com`.toLowerCase(), kind: 'person',
      since: iso(NOW - age * DAY).slice(0, 10), status: index % 11 === 10 ? 'archived' : 'active'
    };
  });
  return [...regulars, ...newer];
}

/** Per customer: the orders in the orders sample's year and what they brought in (paid, net of refunds), written out once from that sample. */
const FROM_ORDERS: Readonly<Record<string, readonly [number, number]>> = {
  'cus-1': [39, 341600],
  'cus-2': [36, 304000],
  'cus-3': [32, 338700],
  'cus-4': [38, 442300],
  'cus-5': [35, 288200],
  'cus-6': [34, 236700],
  'cus-7': [33, 355600],
  'cus-8': [35, 276700],
  'cus-9': [37, 390400],
  'cus-10': [50, 411700],
  'cus-11': [40, 368300],
  'cus-12': [32, 269100],
  'cus-13': [39, 379000],
  'cus-14': [22, 177200],
  'cus-15': [13, 100000],
  'cus-16': [10, 64500],
  'cus-17': [42, 474500],
  'cus-18': [49, 486600],
  'cus-19': [40, 410900],
  'cus-20': [43, 570300],
  'cus-21': [37, 425800],
  'cus-22': [38, 430300],
  'cus-23': [22, 230600],
  'cus-24': [21, 231500],
  'cus-26': [1, 18900],
  'cus-29': [1, 0],
  'cus-31': [2, 29700],
  'cus-32': [2, 14800],
  'cus-33': [2, 7300],
  'cus-34': [2, 18600],
  'cus-36': [3, 17100],
  'cus-37': [1, 4900],
  'cus-38': [4, 9000],
  'cus-39': [4, 57600],
  'cus-40': [3, 20500],
  'cus-41': [2, 9300],
  'cus-42': [5, 57500],
  'cus-43': [7, 53900],
  'cus-44': [6, 33300],
  'cus-45': [3, 19200],
  'cus-47': [7, 69000],
  'cus-48': [6, 71900],
  'cus-49': [6, 103600],
  'cus-50': [14, 79200],
  'cus-51': [13, 93200],
  'cus-52': [15, 93800],
};

const TAGS = ['vip', 'office', 'gift', 'newsletter'] as const;

function makeCustomers(): Row[] {
  const rng = seeded(2027);
  const yearStart = Math.floor(NOW / DAY) * DAY - 364 * DAY;
  return whoIsWho().map((who): Row => {
    const [recent, revenue] = FROM_ORDERS[who.id] ?? [0, 0];
    const firm = who.kind === 'firm';
    // Whoever was already a customer before the year of orders has bought before it as well.
    const earlier = Date.parse(who.since) < yearStart ? 1 + Math.floor(rng() * (firm ? 12 : 6)) : 0;
    const average = (firm ? 21_000 : 8_500) * (0.7 + rng() * 0.6);
    const tags = firm ? ['office'] : rng() < 0.3 ? [pick(TAGS, rng())] : [];
    return {
      id: who.id, name: who.name, email: who.email, kind: who.kind, since: who.since, orders: recent + earlier,
      lifetime: revenue + Math.round((earlier * average) / 100) * 100, status: who.status, tags,
      notes: !firm && Number(who.id.slice(4)) % 6 === 1 && Number(who.id.slice(4)) > 24 ? 'Prefers delivery to the office.' : '',
    };
  });
}

/** About 50 customers, in memory. The first 24 are the shop's regulars the other samples refer to by id. Its dates end on the day of `now`. */
export function sampleCustomers(now = new Date().toISOString()): Source {
  return sampleSource(moveDates(makeCustomers(), SAMPLE_NOW, now), { searchKeys: ['name', 'email'], idPrefix: 'cus-' });
}
