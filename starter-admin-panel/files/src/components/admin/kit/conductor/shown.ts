import type { Field, Page, Row, Value } from '../admin-types';
import type { Installed, Step, Visit } from './house';

/*
 * What of a record a screen may send. A field can be declared for a link, a condition or the search and stand on no
 * page; whoever reads the traffic of the page would see it all the same. So every screen names what it shows.
 */

/** What the view draws of an event in a record's history. */
const EVENT = ['at', 'title', 'text', 'tone'];

function drawnBy(page: Page): (string | undefined)[] {
  switch (page.view) {
    case 'list': return [...page.columns];
    case 'record': return [page.statusKey, page.historyKey, ...(page.highlights ?? []), ...page.sections.flatMap((section) => section.fields)];
    case 'board': return [page.groupBy, page.sum, page.card.title, page.card.person, ...(page.card.meta ?? [])];
    case 'calendar': return [page.startKey, page.endKey, page.titleKey, page.toneKey, page.laneKey, page.blockedFromKey, page.blockedToKey, page.waiting?.key, ...(page.meta ?? [])];
    default: return [];
  }
}

/** The keys of the fields a page draws: the ones it names, the record's title, and what a progress is measured against. */
export function shownKeys({ module, fields }: Installed, page: Page): Set<string> {
  const keys = new Set([module.resource?.titleKey, ...drawnBy(page)].filter((key) => key !== undefined));
  for (const key of [...keys]) {
    const max = fields.get(key)?.max;
    if (typeof max === 'string') keys.add(max);
  }
  return keys;
}

/** Every field this user can see somewhere in the module. */
export function keysFor(visit: Visit, installed: Installed): Set<string> {
  return new Set(installed.routes.filter(({ page }) => visit.opens(page)).flatMap(({ page }) => [...shownKeys(installed, page)]));
}

/** The fields a page works with, in the order the module declares them: what it draws, and the filters it offers. */
export function fieldsOf(installed: Installed, page: Page): ReadonlyMap<string, Field> {
  const keys = shownKeys(installed, page);
  const filters = page.view === 'list' || page.view === 'board';
  return new Map([...installed.fields].filter(([key, field]) => keys.has(key) || (filters && field.filterable)));
}

/** The small rows of a `lines` field, cut to its columns like any other record. */
function linesOut(field: Field, value: Value): Value {
  if (!Array.isArray(value)) return null;
  const columns = field.columns ?? [];
  const keys = [...EVENT, ...columns.flatMap(({ key, max }) => (typeof max === 'string' ? [key, max] : [key]))];
  return (value as readonly Value[]).flatMap((line) => {
    if (typeof line !== 'object' || line === null || Array.isArray(line)) return [];
    const cells = line as Readonly<Record<string, Value>>;
    return [Object.fromEntries(keys.flatMap((key) => (cells[key] === undefined ? [] : [[key, cells[key]]])))];
  });
}

/** A record as the browser gets it: what the page draws, and what the forms it offers on this very record start from. */
export function rowOut({ fields }: Installed, keys: ReadonlySet<string>, offered: readonly Step[], row: Row): Row {
  const forms = offered.filter(({ action }) => action.prefill).flatMap((step) => step.fields.map(({ key }) => key));
  const out: Record<string, Value> = {};
  for (const key of new Set([...keys, ...forms])) {
    const value = row[key];
    const field = fields.get(key);
    if (value !== undefined) out[key] = field?.kind === 'lines' ? linesOut(field, value) : value;
  }
  return { ...out, id: row.id };
}
