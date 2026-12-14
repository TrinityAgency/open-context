import type { Row, Source, Value } from './admin-types';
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

/** One item of a list, chosen by a number from 0 up to 1. */
function pick<T>(list: readonly T[], r: number): T {
  const item = list[Math.floor(r * list.length)];
  if (item === undefined) throw new Error('empty list');
  return item;
}

/* The firms among the shop's customers (the same ids as in the customers module). */
const CUSTOMERS = [
  { id: 'cus-17', name: 'Birchwood Studio', email: 'orders@birchwood.example.com', kind: 'firm', since: '2024-04-08', address: 'Birchwood Studio\nFabrikhof 3\n10997 Berlin' },
  { id: 'cus-18', name: 'Northfield Architects', email: 'office@northfield.example.com', kind: 'firm', since: '2024-07-15', address: 'Northfield Architects\nHafenstraße 22\n24103 Kiel' },
  { id: 'cus-19', name: 'Quill & Co Accounting', email: 'hello@quillco.example.com', kind: 'firm', since: '2024-10-01', address: 'Quill & Co Accounting\nMarktplatz 5\n99084 Erfurt' },
  { id: 'cus-20', name: 'Harbourlight Dental', email: 'practice@harbourlight.example.com', kind: 'firm', since: '2025-02-24', address: 'Harbourlight Dental\nSpeicherstraße 14\n20457 Hamburg' },
  { id: 'cus-21', name: 'Tidewater Print Shop', email: 'shop@tidewater.example.com', kind: 'firm', since: '2025-05-12', address: 'Tidewater Print Shop\nGerberstraße 9\n04109 Leipzig' },
  { id: 'cus-22', name: 'Greenhouse Coworking', email: 'team@greenhouse.example.com', kind: 'firm', since: '2025-08-18', address: 'Greenhouse Coworking\nAlte Gärtnerei 1\n79098 Freiburg' },
  { id: 'cus-23', name: 'Kestrel Software', email: 'office@kestrel.example.com', kind: 'firm', since: '2025-12-02', address: 'Kestrel Software\nTechnologiepark 7\n44227 Dortmund' },
  { id: 'cus-24', name: 'Alder Legal Partners', email: 'frontdesk@alder.example.com', kind: 'firm', since: '2026-02-16', address: 'Alder Legal Partners\nRatsgasse 2\n55116 Mainz' },
] as const;

/* Firms that are customers carry their id, so the company links to the customer; prospects have none yet. */
const COMPANIES: readonly { name: string; customerId: string | null }[] = [
  ...CUSTOMERS.filter((c) => c.kind === 'firm').map((c) => ({ name: c.name, customerId: c.id })),
  { name: 'Fernhill Logistics', customerId: null },
  { name: 'Coppergate Hotels', customerId: null },
  { name: 'Lakeside Primary School', customerId: null },
  { name: 'Maple Row Clinic', customerId: null },
  { name: 'Stonebridge Estates', customerId: null },
  { name: 'Orchard Lane Bakery', customerId: null },
  { name: 'Helix Design Lab', customerId: null },
  { name: 'Riverbend Library', customerId: null },
];
const OWNERS = ['Mara Lind', 'Jonas Feld', 'Ines Corvo'] as const;
/** Per seat, what each kind of job costs next to an average one. */
const WORTH = [0.6, 1.4, 1.0, 1.1, 0.35, 0.8, 0.7, 1.6] as const;
const WHAT = ['Office lighting refit', 'Standing desks', 'Reception furniture', 'Meeting room set', 'Lamp bundle', 'Task chairs', 'Storage wall', 'Shared desk fit-out'] as const;
const NEXT = ['Send the offer', 'Call to confirm the budget', 'Book a showroom visit', 'Wait for the signed quote', 'Agree delivery dates', 'Send three samples', 'Ask for a purchase order'] as const;
const WHY = ['Chose a cheaper supplier', 'Budget was cut', 'Project postponed', 'Needed delivery within a week'] as const;

const STAGE_TITLES: Record<string, string> = { lead: 'Lead', qualified: 'Qualified', proposal: 'Proposal', negotiation: 'Negotiation', won: 'Won' };

function makeDeals(): Row[] {
  const rng = seeded(88);
  const plan = [...Array<string>(8).fill('lead'), ...Array<string>(9).fill('qualified'), ...Array<string>(9).fill('proposal'), ...Array<string>(7).fill('negotiation'), ...Array<string>(8).fill('won'), ...Array<string>(5).fill('lost')];
  return plan.map((stage, index): Row => {
    const company = pick(COMPANIES, (((index * 7 + Math.floor(rng() * 3)) % COMPANIES.length) + 0.5) / COMPANIES.length);
    const seats = [4, 6, 8, 12, 20][Math.floor(rng() * 5)] ?? 6;
    const title = `${WHAT[(index * 3) % WHAT.length] ?? 'Office fit-out'}, ${seats} seats`;
    const createdAge = 20 + rng() * 69;
    const created = NOW - createdAge * DAY;
    const closed = stage === 'won' || stage === 'lost';
    const close = closed ? NOW - rng() * Math.min(createdAge, 40) * DAY : NOW + (rng() * 55 - 8) * DAY;
    const history: Value[] = [{ at: iso(created), title: 'Deal created', text: 'Mara Lind', tone: 'neutral' }];
    const reached = stage === 'lost' ? 1 + Math.floor(rng() * 3) : ['lead', 'qualified', 'proposal', 'negotiation', 'won'].indexOf(stage);
    for (let step = 1; step <= reached; step += 1) {
      const name = ['lead', 'qualified', 'proposal', 'negotiation', 'won'][step] ?? 'lead';
      history.push({ at: iso(created + (step * (createdAge - 1) * DAY) / 6), title: `Moved to ${STAGE_TITLES[name] ?? name}`, text: '', tone: name === 'won' ? 'good' : 'info' });
    }
    const reason = stage === 'lost' ? (WHY[index % WHY.length] ?? WHY[0]) : '';
    if (stage === 'lost') history.push({ at: iso(close), title: `Lost: ${reason}`, text: '', tone: 'bad' });
    return {
      id: `deal-${index + 1}`,
      title,
      company: company.name,
      customerId: company.customerId,
      // 4 to 20 seats at 1,100 to 1,900 each, by the kind of job: about 2,000 to 60,000.
      value: Math.round((seats * (110_000 + rng() * 80_000) * (WORTH[(index * 3) % WORTH.length] ?? 1)) / 10_000) * 10_000,
      stage,
      owner: pick(OWNERS, rng()),
      nextStep: closed ? '' : (pick(NEXT, rng())),
      closeDate: iso(close).slice(0, 10),
      lostReason: reason,
      history,
    };
  });
}

/** 46 deals across the six stages, in memory. Pass it as `source` to `pipeline()`. Its dates end on the day of `now`. */
export function samplePipeline(now = new Date().toISOString()): Source {
  return sampleSource(moveDates(makeDeals(), SAMPLE_NOW, now), { searchKeys: ['title', 'company', 'owner'], idPrefix: 'deal-' });
}
