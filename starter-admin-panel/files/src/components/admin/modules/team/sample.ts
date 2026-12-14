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


const MEMBERS = [
  { name: 'Mara Lind', role: 'owner', state: 'active', seen: 0.02 },
  { name: 'Jonas Feld', role: 'support', state: 'active', seen: 0.4 },
  { name: 'Ines Corvo', role: 'viewer', state: 'active', seen: 2 },
  { name: 'Hedda Brandl', role: 'manager', state: 'active', seen: 0.1 },
  { name: 'Kofi Mensah', role: 'support', state: 'active', seen: 1.2 },
  { name: 'Lotte Vandenberg', role: 'viewer', state: 'active', seen: 6 },
  { name: 'Ravi Chandra', role: 'manager', state: 'active', seen: 0.7 },
  { name: 'Anneke Dijk', role: 'support', state: 'active', seen: 3 },
  { name: 'Selma Aydin', role: 'support', state: 'active', seen: 0.3 },
  { name: 'Milo Ferrante', role: 'viewer', state: 'active', seen: 11 },
  { name: 'Dora Weiss', role: 'manager', state: 'active', seen: 4 },
  { name: 'Tessa Quinn', role: 'support', state: 'deactivated', seen: 52 },
  { name: 'Emil Rask', role: 'viewer', state: 'invited', seen: null },
  { name: 'Piet Hendriks', role: 'viewer', state: 'invited', seen: null },
] as const;

function makeMembers(): Row[] {
  const rng = seeded(5);
  return MEMBERS.map((member, index): Row => ({
    id: `mem-${index + 1}`,
    name: member.name,
    email: `${member.name.toLowerCase().replace(' ', '.')}@example.com`,
    role: member.role,
    // Someone seen "0.3 days ago" was here a few hours back; nobody is older than the 90 days.
    lastSeen: member.seen === null ? null : iso(NOW - (member.seen + rng() * 0.2) * DAY),
    state: member.state,
  }));
}

/** Fourteen people at the shop: the first three are the users of the admin's preview. Pass it as `source` to `team()`. Its dates end on the day of `now`. */
export function sampleTeam(now = new Date().toISOString()): Source {
  return sampleSource(moveDates(makeMembers(), SAMPLE_NOW, now), { searchKeys: ['name', 'email'], idPrefix: 'mem-' });
}
