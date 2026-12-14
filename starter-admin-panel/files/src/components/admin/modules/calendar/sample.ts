import { staleRecord, type Option, type Row, type Source, type Value } from './admin-types';
import type { CalendarLists, CalendarService } from './module';
import { bookingRefused } from './refusal';
import { pickRows } from './sample-source';

/** The moment the sample world stands at, for a preview or a test that must not move. */
export const SAMPLE_NOW = '2026-06-15T10:30:00Z';

const MINUTE = 60_000;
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

/* ── Who travels, for what, and where ─────────────────────────────────────────────────────────────────────────────── */

/** Three of the team, by the ids the team module gives them. */
const PEOPLE: readonly Option[] = [
  { value: 'mem-5', label: 'Kofi Mensah' },
  { value: 'mem-7', label: 'Ravi Chandra' },
  { value: 'mem-9', label: 'Selma Aydin' },
];

const SERVICES: readonly CalendarService[] = [
  { value: 'measure-45', label: 'Measuring, 45 minutes', minutes: 45, before: 10, after: 5, visit: true },
  { value: 'assembly-90', label: 'Assembly, 90 minutes', minutes: 90, before: 15, after: 15, visit: true },
  { value: 'assembly-60', label: 'Assembly, 60 minutes', minutes: 60, before: 15, after: 15, visit: true },
  { value: 'repair-30', label: 'Repair, 30 minutes', minutes: 30, before: 10, after: 10, visit: true },
  { value: 'showroom-45', label: 'Advice in the showroom, 45 minutes', minutes: 45, before: 0, after: 5 },
];

const AREAS: readonly Option[] = [{ value: 'north', label: 'North' }, { value: 'centre', label: 'Centre' }, { value: 'south', label: 'South' }];

/** Customers of the same invented shop, by the ids and the names the customers module gives them. */
const CUSTOMERS = [
  { id: 'cus-1', name: 'Mira Landgraf', phone: '+49 30 5550 0101', area: 'north', address: 'Lindenstieg 12, 3rd floor' },
  { id: 'cus-2', name: 'Tobias Henke', phone: '+49 30 5550 0102', area: 'centre', address: 'Mühlenkamp 7, bell "Henke"' },
  { id: 'cus-4', name: 'Jonas Albrecht', phone: '+49 30 5550 0104', area: 'south', address: 'Birkenallee 3, parking in the yard' },
  { id: 'cus-5', name: 'Priya Nandakumar', phone: '+49 30 5550 0105', area: 'centre', address: 'Gartenweg 18, door code 4471' },
  { id: 'cus-6', name: 'Felix Sauer', phone: '', email: 'felix.sauer@example.com', area: 'south', address: 'Am Brunnen 4' },
  { id: 'cus-7', name: 'Noor Haddad', phone: '+49 30 5550 0107', area: 'north', address: 'Wiesengrund 9, 1st floor left' },
  { id: 'cus-8', name: 'Lukas Brandt', phone: '+49 30 5550 0108', area: 'centre', address: 'Schulterblick 15' },
  { id: 'cus-10', name: 'Hanna Kowalczyk', phone: '+49 30 5550 0110', area: 'north', address: 'Rosenhof 2, back building' },
  { id: 'cus-17', name: 'Birchwood Studio', phone: '+49 30 5550 0117', area: 'centre', address: 'Uferstrasse 66, goods lift' },
  { id: 'cus-18', name: 'Northfield Architects', phone: '+49 30 5550 0118', area: 'north', address: 'Kastanienplatz 3, 5th floor' },
  { id: 'cus-20', name: 'Harbourlight Dental', phone: '+49 30 5550 0120', area: 'south', address: 'Hafenweg 21, ring at reception' },
  { id: 'cus-22', name: 'Greenhouse Coworking', phone: '+49 30 5550 0122', area: 'centre', address: 'Eschenring 18, door code 2208' },
  { id: 'cus-23', name: 'Kestrel Software', phone: '+49 30 5550 0123', area: 'south', address: 'Hainbuchenweg 21' },
] as const;

/* ── A week and a half around now ─────────────────────────────────────────────────────────────────────────────────── */

type Appointment = {
  id: string; customer: string; customerId: string | null; phone: string; email: string; address: string; area: string | null; service: string; person: string;
  start: string; end: string; before: number; after: number; status: string; until: string | null; cancelledBy: string | null;
};

const iso = (ms: number): string => `${new Date(ms).toISOString().slice(0, 19)}Z`;

/** Visits between 8 and 16 o'clock UTC, which is the middle of the day from Lisbon to Helsinki. Nobody is in two places. */
function makeAppointments(now: number): Appointment[] {
  const rng = seeded(41);
  const today = Math.floor(now / DAY) * DAY;
  const rows: Appointment[] = [];
  let turn = 0;
  const put = (person: string, service: CalendarService, start: number, status: string, more: Partial<Appointment> = {}): void => {
    // Every customer in turn, so that nobody is visited twice in one day.
    const customer = CUSTOMERS[turn % CUSTOMERS.length]!;
    turn += 5;
    rows.push({
      id: `apt-${rows.length + 1}`, customer: customer.name, customerId: customer.id, phone: customer.phone, email: 'email' in customer ? customer.email : '',
      address: service.visit ? customer.address : '', area: service.visit ? customer.area : null, service: service.value, person,
      start: iso(start), end: iso(start + service.minutes * MINUTE), before: service.before ?? 0, after: service.after ?? 0, status, until: null, cancelledBy: null, ...more,
    });
  };

  for (let day = -6; day <= 11; day += 1) {
    const midnight = today + day * DAY;
    const weekday = new Date(midnight).getUTCDay();
    // Nobody works at the weekend, but whoever looks at the sample on a Sunday should not find an empty today.
    if ((weekday === 0 || weekday === 6) && day !== 0) continue;
    for (const { value: person } of PEOPLE) {
      let free = midnight + (8 * 60 + 15 * Math.floor(rng() * 4)) * MINUTE;
      while (rng() < (day > 4 ? 0.6 : 0.9)) {
        const service = SERVICES[Math.floor(rng() * SERVICES.length)]!;
        // The time blocked before it, then a start on the quarter of an hour.
        const start = Math.ceil((free + (service.before ?? 0) * MINUTE) / (15 * MINUTE)) * 15 * MINUTE;
        const end = start + service.minutes * MINUTE;
        if (end > midnight + 16 * 60 * MINUTE) break;
        // Until the next: what is blocked after it, and 15 to 45 minutes of way.
        free = end + ((service.after ?? 0) + 15 + 15 * Math.floor(rng() * 3)) * MINUTE;
        const asked = rng();
        const until = Math.min(start - 60 * MINUTE, now + (2 + Math.floor(rng() * 30)) * 60 * MINUTE);
        if (end <= now) put(person, service, start, asked < 0.06 ? 'no_show' : 'completed');
        else if (asked < 0.14 && until > now + 30 * MINUTE) put(person, service, start, 'held', { until: iso(until) });
        else put(person, service, start, 'confirmed');
      }
    }
  }
  // What came to nothing: it takes no time, so it may stand where somebody else is booked by now.
  const [measure, assembly, repair] = [SERVICES[0]!, SERVICES[2]!, SERVICES[3]!];
  put('mem-5', assembly, today - 2 * DAY + 12 * 60 * MINUTE, 'cancelled', { cancelledBy: 'customer' });
  put('mem-9', measure, today + DAY + 9 * 60 * MINUTE, 'cancelled', { cancelledBy: 'business' });
  put('mem-7', repair, today + DAY + 13 * 60 * MINUTE, 'declined');
  put('mem-7', assembly, today - DAY + 10 * 60 * MINUTE, 'expired');
  return rows;
}

/* ── The source: what a database with its laws would answer ───────────────────────────────────────────────────────── */

const LIVE = new Set(['held', 'confirmed']);
const at = (value: string): number => Date.parse(value);

/**
 * About ninety appointments around `now`, in memory, with the people, services and areas they belong to. Pass it as `source`
 * to `calendar()`. With `now` its clock stands still; without, it runs, and a request that nobody answers lapses.
 *
 * It refuses as a database should: nobody is booked twice, the time blocked around a visit included. It looks and writes
 * in one step, with nothing awaited in between, so of two bookings at the same moment one goes through. It knows no ways
 * between areas: that is left to a database that does (README.md).
 */
export function sampleCalendar(now?: string): Source & CalendarLists {
  const clock = now === undefined ? () => Date.now() : () => Date.parse(now);
  let rows = makeAppointments(clock());
  let next = rows.length + 1;

  /** A request whose time to answer is over reads as expired. Nobody has to come by and say so. */
  const seen = (row: Appointment): Row => (row.status === 'held' && row.until !== null && at(row.until) <= clock() ? { ...row, status: 'expired', until: null } : { ...row });
  const isLive = (row: Appointment): boolean => LIVE.has(String(seen(row).status));
  const blocked = (row: Appointment): readonly [number, number] => [at(row.start) - row.before * MINUTE, at(row.end) + row.after * MINUTE];
  const clashes = (wish: Appointment): boolean => {
    const [from, to] = blocked(wish);
    return rows.some((row) => row.id !== wish.id && row.person === wish.person && isLive(row) && blocked(row)[0] < to && blocked(row)[1] > from);
  };

  return {
    people: PEOPLE,
    services: SERVICES,
    areas: AREAS,
    async list(query) {
      return pickRows(rows.map(seen), query, ['customer', 'phone', 'email']);
    },
    async get(id) {
      const row = rows.find((one) => one.id === id);
      return row ? seen(row) : null;
    },
    async create(values) {
      const row = { ...values, id: `apt-${next}` } as unknown as Appointment;
      if (clashes(row)) throw bookingRefused('taken');
      next += 1;
      rows = [...rows, row];
      return seen(row);
    },
    async update(id, patch: Readonly<Record<string, Value>>, before) {
      const old = rows.find((one) => one.id === id);
      if (!old) throw new Error(`No record ${id}`);
      if (before && JSON.stringify(before) !== JSON.stringify(seen(old))) throw staleRecord(id);
      const row = { ...old, ...patch, id } as Appointment;
      if (row.status !== 'held') row.until = null;
      if (('start' in patch || 'person' in patch) && clashes(row)) throw bookingRefused('taken');
      rows = rows.map((one) => (one.id === id ? row : one));
      return seen(row);
    },
  };
}
