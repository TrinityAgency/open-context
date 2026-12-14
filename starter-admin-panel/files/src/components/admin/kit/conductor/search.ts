import type { Field, Row } from '../admin-types';
import type { Hit } from '../frame';
import { ADMIN_LABELS } from '../labels';
import { formats } from '../ui/format';
import { readSearch, toHref } from './address';
import type { Installed, Visit } from './house';
import { recordHref, titleOf } from './links';
import { keysFor } from './shown';

const EACH = 5;
const ALL = 20;

/** The value as the page writes it: a moment by the clock of the admin, a state by its name. */
function noteOf({ ctx }: Visit, field: Field | undefined, row: Row): string {
  const value = field && row[field.key];
  if (!field) return '';
  const format = formats(ctx, ADMIN_LABELS);
  if (typeof value === 'number') return field.kind === 'money' || field.kind === 'percent' ? format.figure(value, field.kind) : `${format.number(value)}${field.unit ? ` ${field.unit}` : ''}`;
  if (typeof value !== 'string' || !value) return '';
  if (field.kind === 'datetime') return value.length === 10 ? format.date(value) : format.dateTime(value);
  if (field.kind === 'date') return format.date(value);
  return field.options?.find((option) => option.value === value)?.label ?? value;
}

async function searchIn(visit: Visit, installed: Installed, words: string): Promise<Hit[]> {
  const { module, href, routes } = installed;
  const { resource } = module;
  if (!resource || resource.searchKeys.length === 0) return [];
  // Without a page for one record, a hit opens the list searched for it.
  const list = routes.find(({ page, fixed }) => page.view === 'list' && fixed && visit.opens(page));
  // The line under the title helps to tell two hits apart. It says nothing that stands on no page of this user.
  const seen = keysFor(visit, installed);
  const noteKey = [resource.noteKey, ...resource.searchKeys].find((key) => key !== undefined && key !== resource.titleKey && seen.has(key));
  try {
    const { rows } = await resource.source.list({ search: words, ...(list?.page.view === 'list' && list.page.sort && { sort: list.page.sort }), page: 1, size: EACH });
    return rows.slice(0, EACH).flatMap((row): Hit[] => {
      const title = titleOf(installed, row);
      const to = recordHref(visit, module.id, row.id) ?? (list ? toHref({ path: `${href}${list.page.path}`, query: { q: title } }) : null);
      return to ? [{ id: row.id, title, note: noteKey === undefined ? '' : noteOf(visit, installed.fields.get(noteKey), row), module: module.id, icon: module.icon, href: to }] : [];
    });
  } catch (error) {
    console.error(`[admin] ${module.id}: the search failed`, error);
    return [];
  }
}

/** Records of every readable module that match, at most five of each and twenty in all. */
export async function searchAll(visit: Visit, text: string): Promise<Hit[]> {
  const words = readSearch({ q: typeof text === 'string' ? text : '' });
  if (!words) return [];
  const found = await Promise.all(visit.modules.map((installed) => searchIn(visit, installed, words)));
  // When there are more than twenty, every module gives up its weakest hits first, so none is pushed out by its place.
  let room = ALL;
  const kept = found.map(() => 0);
  for (let turn = 0; turn < EACH; turn += 1) {
    found.forEach((hits, i) => {
      if (room > 0 && hits.length > turn) {
        kept[i] = turn + 1;
        room -= 1;
      }
    });
  }
  return found.flatMap((hits, i) => hits.slice(0, kept[i]));
}
