import type { Action, Condition, PanelData, Row, Scalar, Value } from '../admin-types';
import type { ScreenRow } from '../frame';
import { parseHref, segmentsInside } from './address';
import { routeAt, type Installed, type Step, type Visit } from './house';
import { rowOut } from './shown';

/** The full path of a record, or null when its module is not installed, not readable or has no page for one record. */
export function recordHref(visit: Visit, moduleId: string, id: Value | undefined): string | null {
  if (typeof id !== 'string' && typeof id !== 'number') return null;
  const installed = visit.find(moduleId);
  const route = installed?.routes.find(({ page }) => page.view === 'record' && visit.opens(page));
  if (!installed || !route || id === '') return null;
  return `${installed.href}/${route.segments.map((part) => (part === ':id' ? encodeURIComponent(id) : part)).join('/')}`;
}

/** A path a module wrote ("/ord-2", "?tab=open") → the full path, or undefined when it leads nowhere this user may go. */
export function insideHref(visit: Visit, installed: Installed, href: string | undefined): string | undefined {
  if (href === undefined) return undefined;
  const { path } = parseHref(href);
  const segments = segmentsInside('', path);
  const hit = segments && routeAt(installed, segments);
  if (!hit || !visit.opens(hit.route.page)) return undefined;
  return `${installed.href}${path === '/' ? '' : path}${href.slice(path.length)}`;
}

/** The records and ranks of a panel carry paths of their own. */
export function linkPanel(visit: Visit, installed: Installed, data: PanelData): PanelData {
  if (data.kind === 'records') return { ...data, items: data.items.map((item) => ({ ...item, href: insideHref(visit, installed, item.href) })) };
  if (data.kind === 'rank') return { ...data, items: data.items.map((item) => ({ ...item, href: insideHref(visit, installed, item.href) })) };
  return data;
}

/* ── Rows ───────────────────────────────────────────────────────────────────────────────────────────────────────── */

/** An action's conditions as a list, however the module wrote them. */
export const conditionsOf = ({ when }: Pick<Action, 'when'>): readonly Condition[] => (when === undefined ? [] : 'key' in when ? [when] : when);

/** Does this row still allow the action? */
export function meets({ action }: Step, row: Row): boolean {
  return conditionsOf(action).every((condition) => {
    const value = row[condition.key] ?? null;
    return (Array.isArray(value) ? value : [value]).some((one) => condition.in.includes(one as Scalar));
  });
}

/** The actions on single rows that this user's role allows; whether a row allows them is asked per row. */
export function rowSteps(visit: Visit, installed: Installed): Step[] {
  return [...installed.steps.values()].filter(({ action }) => action.on !== 'module' && visit.can(action.access));
}

/** A row ready to draw on a page that shows these fields, with the links of those and what may be done with it now. */
export function screenRow(visit: Visit, installed: Installed, steps: readonly Step[], keys: ReadonlySet<string>, row: Row): ScreenRow {
  const offered = steps.filter((step) => meets(step, row));
  const links: Record<string, string> = {};
  for (const { key, ref } of installed.fields.values()) {
    const href = ref && keys.has(key) && recordHref(visit, ref.module, row[ref.idKey]);
    if (href) links[key] = href;
  }
  return {
    row: rowOut(installed, keys, offered, row),
    href: recordHref(visit, installed.module.id, row.id),
    links,
    allowed: offered.map(({ action }) => action.id),
  };
}

/** What a record is called. A number or a key alone names nothing, so it stands after the word: "Order 1042". */
export function titleOf({ module, fields }: Installed, row: Row): string {
  if (!module.resource) return row.id;
  const { one, titleKey } = module.resource;
  const value = row[titleKey];
  const name = value === null || value === undefined || value === '' ? row.id : String(value);
  return fields.get(titleKey)?.kind === 'code' ? `${one.charAt(0).toUpperCase()}${one.slice(1)} ${name}` : name;
}
