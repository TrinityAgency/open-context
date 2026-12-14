import type {
  BoardPage, CalendarPage, CustomPage, FeedPage, FormPage, ListPage, MatrixPage, MetricsPage, Page, Query, RecordPage, Resource, Row, Source, TrailEntry, Value,
} from '../admin-types';
import type { Address, ResourceSpec, Screen, ScreenOf, ScreenRow } from '../frame';
import { addDays, firstWeekday } from '../views/month';
import { spanOf } from '../views/hours';
import { readDay, readList, readMonth, readPage, readSearch, readSpan, readWhere, segmentsInside } from './address';
import { fieldOut, routeAt, specOf, type House, type Installed, type Route, type Step, type Visit } from './house';
import { recordHref, rowSteps, screenRow, titleOf } from './links';
import { loadOverview, loadPanel, RANGES, readRange } from './panels';
import { fieldsOf, shownKeys } from './shown';
import { readTrail } from './trail';

type Head = Pick<Screen, 'module' | 'title' | 'text' | 'crumbs' | 'siblings' | 'actions'>;

/** One page being resolved: everything its loader needs. */
type Job<P> = { house: House; visit: Visit; installed: Installed; page: P; query: Address['query']; params: Record<string, string>; head: Head };

const DAY = 86_400_000;
/** The most rows a board or a calendar draws: beyond it a page is no longer looked at but searched. */
const BOARD_ROWS = 500;
const CALENDAR_ROWS = 1000;
const TRAIL_LINES = 50;

const bare = (title: string): Head => ({ module: null, title, crumbs: [{ title, href: null }], siblings: [], actions: [] });

/** The same answer for "there is no such page" and "not yours", so the address bar cannot be used to find out. */
const missing = ({ labels }: House): Screen => ({ ...bare(labels.missingTitle), text: labels.missingText, view: 'missing' });

export const slotOf = (moduleId: string, path: string): string => `${moduleId}:${path}`;

function headOf(visit: Visit, installed: Installed, { page, fixed }: Route): Head {
  const { module, href, routes, steps } = installed;
  const isHome = page.path === '';
  return {
    module: { id: module.id, title: module.title, icon: module.icon, href },
    title: page.title,
    ...(page.text !== undefined && { text: page.text }),
    crumbs: isHome ? [{ title: module.title, href: null }] : [{ title: module.title, href }, { title: page.title, href: null }],
    siblings: fixed
      ? routes.filter((route) => route.fixed && visit.opens(route.page)).map((route) => ({ title: route.page.title, href: `${href}${route.page.path}`, current: route.page === page }))
      : [],
    // An action that saves a form stands in that form, with its values; it starts nowhere else.
    actions: [...steps.values()].filter((step) => step.action.on === 'module' && !step.form && visit.can(step.action.access)).map(specOf),
  };
}

function resourceOf({ module }: Installed): Resource {
  if (!module.resource) throw new Error(`${module.id} has no resource`); // conduct() refuses such a page at the start
  return module.resource;
}

/** The resource as a page knows it: with the fields it draws or filters by. */
function resourceSpec(installed: Installed, page: Page): ResourceSpec {
  const { one, many, titleKey, searchKeys } = resourceOf(installed);
  return { one, many, fields: [...fieldsOf(installed, page).values()].map(fieldOut), titleKey, searchable: searchKeys.length > 0 };
}

/** Draws the rows of a page, and lists what may be done with them. */
function rowsFor(visit: Visit, installed: Installed, page: Page): { draw(row: Row): ScreenRow; steps: Step[] } {
  const steps = rowSteps(visit, installed);
  const keys = shownKeys(installed, page);
  return { steps, draw: (row) => screenRow(visit, installed, steps, keys, row) };
}

/** The page as the browser may know it: without its kind (the screen says it) and the permission it needs. */
function shown<P extends { view: string; access?: string }>(page: P): Omit<P, 'view'> {
  const rest: Partial<P> = { ...page };
  delete rest.view;
  delete rest.access;
  return rest as Omit<P, 'view'>;
}

/* ── The kinds of page ──────────────────────────────────────────────────────────────────────────────────────────── */

type Where = NonNullable<Query['where']>;

/** Two conditions at once. On the same field only values both allow remain; none left means no row can match: null. */
function both(a: Where, b: Where): Where | null {
  const where: Record<string, Where[string]> = { ...a };
  for (const [key, values] of Object.entries(b)) {
    const old = where[key];
    const kept = old?.length ? values.filter((value) => old.includes(value)) : values;
    if (values.length > 0 && kept.length === 0) return null;
    where[key] = kept;
  }
  return where;
}

async function listScreen({ visit, installed, page, query: asked, head }: Job<ListPage>): Promise<Screen> {
  const { source } = resourceOf(installed);
  const tabs = page.tabs ?? [];
  const tab = tabs.find(({ id }) => id === asked.tab) ?? tabs[0];
  let query = readList(asked, fieldsOf(installed, page), tab?.sort ? { ...page, sort: tab.sort } : page);
  const where = both(tab?.where ?? {}, query.where ?? {});

  const load = async () => (where ? source.list({ ...query, where }) : { rows: [], total: 0 });
  const count = async (id: string, of: Query['where']): Promise<[string, number][]> => {
    try {
      return [[id, (await source.list({ ...(of && { where: of }), page: 1, size: 1 })).total]];
    } catch (error) {
      console.error(`[admin] ${installed.module.id}: the tab "${id}" could not be counted`, error);
      return [];
    }
  };
  const [first, counts] = await Promise.all([load(), Promise.all(tabs.map((one) => count(one.id, one.where)))]);

  // The last row of the last page was just removed, or the address is old: show the page that is last now.
  let found = first;
  const last = Math.max(1, Math.ceil(first.total / (query.size ?? 1)));
  if ((query.page ?? 1) > last) {
    query = { ...query, page: last };
    found = await load();
  }

  const { draw, steps } = rowsFor(visit, installed, page);
  return {
    ...head, view: 'list', page: shown(page), resource: resourceSpec(installed, page), query, tab: tab?.id ?? null,
    counts: Object.fromEntries(counts.flat()), rows: found.rows.map(draw), total: found.total, rowActions: steps.map(specOf),
  };
}

/** The lines about one record. The store is asked by words, which finds too much ("ord-1" in "ord-12"); the ids decide. */
async function linesAbout(house: House, moduleId: string, id: string): Promise<TrailEntry[]> {
  try {
    const { rows } = await readTrail(house.trail, { search: id, sort: { key: 'at', dir: 'desc' }, page: 1, size: 200 }, [moduleId]);
    return rows.filter((entry) => entry.targets.some((target) => target.id === id)).slice(0, TRAIL_LINES);
  } catch (error) {
    console.error(`[admin] ${moduleId}: the trail of "${id}" could not be read`, error);
    return [];
  }
}

async function recordScreen({ house, visit, installed, page, params, head }: Job<RecordPage>): Promise<Screen> {
  const row = await resourceOf(installed).source.get(params.id ?? '');
  if (!row) return missing(house);
  const { draw, steps } = rowsFor(visit, installed, page);
  const title = titleOf(installed, row);
  return {
    // Its own actions stand here; "New order" belongs to the list and to the palette.
    ...head, title, crumbs: [...head.crumbs.slice(0, -1), { title, href: null }], actions: [],
    view: 'record', page: shown(page), resource: resourceSpec(installed, page), record: draw(row), rowActions: steps.map(specOf),
    trail: await linesAbout(house, installed.module.id, row.id),
  };
}

async function boardScreen({ visit, installed, page, query, head }: Job<BoardPage>): Promise<Screen> {
  const search = readSearch(query);
  const { rows, total } = await resourceOf(installed).source.list({ ...(search && { search }), where: readWhere(query, installed.fields), page: 1, size: BOARD_ROWS });
  const { draw, steps } = rowsFor(visit, installed, page);
  const move = steps.find(({ action }) => action.id === page.moveAction);
  return {
    ...head, view: 'board', page: shown(page), resource: resourceSpec(installed, page), rows: rows.map(draw), total,
    rowActions: steps.map(specOf), move: move ? specOf(move) : null,
  };
}

const dayOf = (row: Row, key: string | undefined): string => {
  const value = key === undefined ? null : row[key];
  return typeof value === 'string' ? value.slice(0, 10) : '';
};

/** Whatever touches these days, and whether there may be more of it. `where` is the people asked for, when the page has some. */
async function rowsBetween(source: Source, { startKey, endKey }: CalendarPage, from: string, to: string, where: Where | null): Promise<{ rows: Row[]; capped: boolean }> {
  const ask = async (query: Query) => {
    const { rows, total } = await source.list({ ...query, ...(where && { where }), page: 1, size: CALENDAR_ROWS });
    return { rows, full: rows.length < total };
  };
  const starts = await ask({ between: { key: startKey, from, to }, sort: { key: startKey, dir: 'desc' } });
  // What began before these days and still runs is found by its end. Sorted by the beginning, those come first, so a
  // full answer only hides something when its last row began before these days too.
  const runs = endKey ? await ask({ between: { key: endKey, from, to: '9999-12-31' }, sort: { key: startKey, dir: 'asc' } }) : { rows: [], full: false };
  const last = runs.rows.at(-1);

  // A source may know nothing of `between`, so the days are compared here once more.
  const rows = [...new Map([...starts.rows, ...runs.rows].map((row) => [row.id, row])).values()].filter((row) => {
    const start = dayOf(row, startKey);
    return start !== '' && start <= to && (dayOf(row, endKey) || start) >= from;
  });
  return { rows, capped: starts.full || (runs.full && last !== undefined && dayOf(last, startKey) < from) };
}

async function calendarScreen({ house, visit, installed, page, query, head }: Job<CalendarPage>): Promise<Screen> {
  const today = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: house.timeZone }).format(new Date(visit.ctx.now));
  const span = readSpan(query, page.spans);
  const day = readDay(query, today);
  const month = span === 'month' ? readMonth(query, today.slice(0, 7)) : day.slice(0, 7);

  // The days to load. A month borrows a week on both sides for the days its weeks show. A week or a day takes one more on each
  // side: days are cut in UTC here, and the view places an entry by the clock of the admin's zone, which may be up to 14 hours off.
  const first = Date.parse(`${month}-01T00:00:00Z`);
  const utc = (ms: number): string => new Date(ms).toISOString().slice(0, 10);
  const [from, to] = span === 'month'
    ? [utc(first - 7 * DAY), utc(first + 38 * DAY)]
    : ((days) => [addDays(days[0] ?? day, -1), addDays(days.at(-1) ?? day, 1)] as const)(spanOf(span, day, firstWeekday(house.locale)));

  // Whose entries, when the page names the people and the address asks for some of them (only that field, whatever else is filterable).
  const chosen = page.laneKey ? readWhere(query, fieldsOf(installed, page))[page.laneKey] : undefined;
  // What the address asks for narrows what the page draws. Where nothing is left of both, nothing is asked of the source.
  const where = both(page.where ?? {}, page.laneKey && chosen ? { [page.laneKey]: chosen } : {});
  const { rows, capped } = where ? await rowsBetween(resourceOf(installed).source, page, from, to, Object.keys(where).length > 0 ? where : null) : { rows: [], capped: false };
  const { draw } = rowsFor(visit, installed, page);
  return { ...head, view: 'calendar', page: shown(page), resource: resourceSpec(installed, page), span, month, day, rows: rows.map(draw), capped };
}

async function metricsScreen({ house, visit, installed, page, query, head }: Job<MetricsPage>): Promise<Screen> {
  const ranges = [...(page.ranges?.length ? page.ranges : RANGES)];
  const range = readRange(query, ranges);
  return { ...head, view: 'metrics', range, ranges, panels: await Promise.all(page.panels.map((panel) => loadPanel(house, visit, installed, panel, range))) };
}

async function formScreen({ visit, installed, page, head }: Job<FormPage>): Promise<Screen> {
  const loaded = await page.load(visit.ctx);
  const values: Record<string, Value> = {};
  for (const { key } of page.sections.flatMap((section) => section.fields)) {
    const value = loaded[key];
    if (value !== undefined) values[key] = value;
  }
  const step = installed.steps.get(page.saveAction);
  const sections = page.sections.map((section) => ({ ...section, fields: section.fields.map(fieldOut) }));
  return { ...head, view: 'form', sections, values, save: step && visit.can(step.action.access) ? specOf(step) : null };
}

function matrixScreen({ house, page, head }: Job<MatrixPage>): Screen {
  return {
    ...head, view: 'matrix', page: shown(page), roles: [...house.roles],
    modules: house.modules.map(({ module }) => ({ id: module.id, title: module.title, icon: module.icon, permissions: [...module.access.permissions] })),
  };
}

async function feedScreen({ visit, page, query: asked, head }: Job<FeedPage>): Promise<Screen> {
  const search = readSearch(asked);
  const chosen = (asked['f.module'] ?? '').split(',').filter((id) => visit.find(id));
  const query: Query = {
    ...(search && { search }), ...(chosen.length > 0 && { where: { module: chosen } }), sort: { key: 'at', dir: 'desc' }, ...readPage(asked, 50),
  };
  const { rows, total } = await visit.ctx.admin.trail.list(query);
  return {
    ...head, view: 'feed', page: shown(page), total, query,
    entries: rows.map((entry) => ({ ...entry, hrefs: entry.targets.map((target) => recordHref(visit, entry.module, target.id)) })),
  };
}

async function customScreen({ visit, installed, page, params, head }: Job<CustomPage>): Promise<ScreenOf<'custom'>> {
  return { ...head, view: 'custom', data: (await page.load?.({ ...visit.ctx, params })) ?? null, slot: slotOf(installed.module.id, page.path) };
}

function load(job: Omit<Job<null>, 'page'>, page: Route['page']): Screen | Promise<Screen> {
  switch (page.view) {
    case 'list': return listScreen({ ...job, page });
    case 'record': return recordScreen({ ...job, page });
    case 'board': return boardScreen({ ...job, page });
    case 'calendar': return calendarScreen({ ...job, page });
    case 'metrics': return metricsScreen({ ...job, page });
    case 'form': return formScreen({ ...job, page });
    case 'matrix': return matrixScreen({ ...job, page });
    case 'feed': return feedScreen({ ...job, page });
    case 'custom': return customScreen({ ...job, page });
  }
}

/* ── From an address to a screen ────────────────────────────────────────────────────────────────────────────────── */

export async function screenAt(house: House, visit: Visit, { path, query }: Address): Promise<Screen> {
  const segments = segmentsInside(house.base, path);
  if (!segments) return missing(house);
  const [moduleId, ...rest] = segments;
  if (moduleId === undefined) {
    const range = readRange(query, RANGES);
    return { ...bare(house.labels.overview), view: 'overview', range, panels: await loadOverview(house, visit, range) };
  }

  const installed = visit.find(moduleId);
  const hit = installed && routeAt(installed, rest);
  if (!installed || !hit || !visit.opens(hit.route.page)) return missing(house);
  const { page } = hit.route;
  const head = headOf(visit, installed, hit.route);
  try {
    return await load({ house, visit, installed, query, params: hit.params, head }, page);
  } catch (error) {
    console.error(`[admin] ${installed.module.id}: the page "${page.title}" could not be loaded`, error);
    return { ...head, view: 'failed', message: house.labels.pageFailed };
  }
}
