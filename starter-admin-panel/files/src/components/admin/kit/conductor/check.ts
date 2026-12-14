import type { AdminModule, CalendarPage, Field, Page, Role } from '../admin-types';
import { conditionsOf } from './links';

/* What does not fit together in a set of modules, as plain sentences for whoever writes them (English only). */

const NAMES: Record<Page['view'], string> = {
  list: 'list', record: 'record', board: 'board', calendar: 'calendar', metrics: 'page', form: 'form', matrix: 'page', feed: 'page', custom: 'page',
};

function distance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const next = [i];
    for (let j = 1; j <= b.length; j += 1) {
      next.push(Math.min((row[j] ?? 0) + 1, (next[j - 1] ?? 0) + 1, (row[j - 1] ?? 0) + (a[i - 1] === b[j - 1] ? 0 : 1)));
    }
    row = next;
  }
  return row[b.length] ?? 0;
}

const letters = (word: string): string => [...word.toLowerCase()].sort().join('');

/** ` (did you mean "total"?)`, or nothing when no known word is near. Letters in the wrong order count as one slip. */
function nearest(word: string, known: Iterable<string>): string {
  const near = [...known]
    .map((name) => ({ name, far: letters(word) === letters(name) ? 1 : distance(word.toLowerCase(), name.toLowerCase()) }))
    .filter(({ name, far }) => far <= Math.max(1, Math.floor(Math.min(word.length, name.length) / 3)))
    .sort((a, b) => a.far - b.far)[0];
  return near ? ` (did you mean "${near.name}"?)` : '';
}

const twice = (words: readonly string[]): string[] => [...new Set(words.filter((word, i) => words.indexOf(word) !== i))];

const SPAN_NAMES = ['month', 'week', 'day'];

/** What a calendar page says about spans, hours, people, blocked time and meta. */
function checkSpans(page: CalendarPage, name: string, field: (key: string | undefined, what: string) => Field | undefined, say: (sentence: string) => void): void {
  const { spans, hours } = page;
  if (spans?.length === 0) say(`${name} offers no span; leave out "spans" for a month alone`);
  for (const span of twice(spans ?? [])) say(`${name} lists the span "${span}" twice`);
  for (const span of spans ?? []) if (!SPAN_NAMES.includes(span)) say(`${name} offers the span "${span}", but a span is "month", "week" or "day"${nearest(span, SPAN_NAMES)}`);
  const hasHours = (spans ?? []).some((span) => span === 'week' || span === 'day');
  const needs = (what: string): void => {
    if (!hasHours) say(`${name} sets ${what}, which only a week or a day uses, but offers neither; add "week" or "day" to "spans"`);
  };
  if (hours) {
    needs('its hours');
    if (!Number.isInteger(hours.from) || !Number.isInteger(hours.to) || hours.from < 0 || hours.to > 24 || hours.from >= hours.to) {
      say(`${name} draws the hours ${hours.from} to ${hours.to}; they must be whole hours of a day, from 0 to 24, the first before the last`);
    }
  }
  const lane = field(page.laneKey, `${name} takes its people from "${page.laneKey}"`);
  if (lane && (lane.kind !== 'status' || !lane.options?.length)) say(`${name} takes its people from "${lane.key}", but that is no status field with options`);
  else if (lane && !lane.filterable) say(`${name} takes its people from "${lane.key}", but that field is not filterable; the kit filters by options only, so make it \`filterable\``);
  for (const key of [page.blockedFromKey, page.blockedToKey]) {
    const blocked = field(key, `${name} blocks time by "${key}"`);
    if (blocked && blocked.kind !== 'number') say(`${name} blocks time by "${blocked.key}", but that is no number field (the minutes)`);
    if (blocked) needs('blocked time');
  }
  for (const key of page.meta ?? []) field(key, `${name} writes "${key}" under its entries`);
  if (page.meta?.length) needs('meta');
}

function checkModule(module: AdminModule, say: (sentence: string) => void): void {
  const { resource, actions = [], widgets = [], access, pages } = module;
  const fields = new Map((resource?.fields ?? []).map((field) => [field.key, field]));
  const permissions = new Set(access.permissions.map(({ id }) => id));

  const field = (key: string | undefined, what: string): Field | undefined => {
    if (key === undefined) return undefined;
    const found = fields.get(key);
    if (!found) say(`${what}, but there is no such field${nearest(key, fields.keys())}`);
    return found;
  };
  const permission = (id: string | undefined, what: string): void => {
    if (id !== undefined && !permissions.has(id)) say(`${what} needs the permission "${id}", but access.permissions does not declare it${nearest(id, permissions)}`);
  };
  const action = (id: string, what: string, on: 'module' | 'row'): void => {
    const found = actions.find((one) => one.id === id);
    if (!found) say(`${what} with the action "${id}", but there is no such action${nearest(id, actions.map((one) => one.id))}`);
    else if ((found.on === 'module') !== (on === 'module')) say(`${what} with the action "${id}", which must be \`on: '${on}'\``);
  };

  if (!/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(module.id)) say('the id must be small letters, digits and dashes, because it stands in the address');
  if (module.id === 'overview') say('the id "overview" belongs to the kit, choose another');

  for (const { id } of access.permissions) if (!id.startsWith(`${module.id}.`) || id.length === module.id.length + 1) say(`the permission "${id}" must start with "${module.id}."`);
  permission(access.read, 'reading it');

  if (resource) {
    for (const key of twice(resource.fields.map((one) => one.key))) say(`two fields have the key "${key}"`);
    for (const one of resource.fields) {
      if (one.kind === 'status' && !one.options?.length) say(`the status field "${one.key}" has no options`);
      if (typeof one.max === 'string') field(one.max, `the field "${one.key}" is measured against "${one.max}"`);
      if (one.ref && one.ref.idKey !== 'id') field(one.ref.idKey, `the field "${one.key}" links by the id in "${one.ref.idKey}"`);
    }
    field(resource.titleKey, `the resource takes its title from "${resource.titleKey}"`);
    for (const key of resource.searchKeys) field(key, `the resource searches in "${key}"`);
    field(resource.noteKey, `the resource takes the line under its title from "${resource.noteKey}"`);
  }

  for (const path of twice(pages.map((page) => page.path))) say(`two pages have the path "${path}"`);
  for (const page of pages) {
    const name = `the ${NAMES[page.view]} "${page.title}"`;
    if (page.path !== '' && !/^(\/[^/?#\s]+)+$/.test(page.path)) say(`${name} has the path "${page.path}"; write '' or a path that starts with "/"`);
    permission(page.access, name);
    if (!resource && (page.view === 'list' || page.view === 'record' || page.view === 'board' || page.view === 'calendar')) {
      say(`${name} needs a resource, and the module has none`);
      continue;
    }
    switch (page.view) {
      case 'list':
        for (const key of page.columns) field(key, `${name} shows the column "${key}"`);
        for (const tab of page.tabs ?? []) for (const key of Object.keys(tab.where ?? {})) field(key, `${name} filters its tab "${tab.label}" by "${key}"`);
        field(page.sort?.key, `${name} sorts by "${page.sort?.key}"`);
        for (const tab of page.tabs ?? []) field(tab.sort?.key, `${name} sorts its tab "${tab.label}" by "${tab.sort?.key}"`);
        break;
      case 'record':
        if (page.path.split('/').filter((part) => part.startsWith(':')).join() !== ':id') say(`${name} has no ":id" in its path "${page.path}"`);
        field(page.statusKey, `${name} takes its state from "${page.statusKey}"`);
        field(page.historyKey, `${name} takes its history from "${page.historyKey}"`);
        for (const key of page.highlights ?? []) field(key, `${name} highlights "${key}"`);
        for (const section of page.sections) for (const key of section.fields) field(key, `${name} shows "${key}" in the section "${section.title}"`);
        break;
      case 'board': {
        const group = field(page.groupBy, `${name} groups by "${page.groupBy}"`);
        if (group && group.kind !== 'status') say(`${name} groups by "${page.groupBy}", but that is no status field`);
        for (const key of [page.card.title, ...(page.card.meta ?? []), page.card.person]) field(key, `${name} writes "${key}" on its cards`);
        field(page.sum, `${name} sums "${page.sum}"`);
        action(page.moveAction, `${name} moves a card`, 'row');
        break;
      }
      case 'calendar':
        field(page.startKey, `${name} starts at "${page.startKey}"`);
        field(page.endKey, `${name} ends at "${page.endKey}"`);
        field(page.titleKey, `${name} takes its titles from "${page.titleKey}"`);
        field(page.toneKey, `${name} takes its colours from "${page.toneKey}"`);
        for (const key of Object.keys(page.where ?? {})) field(key, `${name} draws only some of its entries, by "${key}"`);
        field(page.waiting?.key, `${name} knows what waits by "${page.waiting?.key}"`);
        checkSpans(page, name, field, say);
        break;
      case 'form':
        action(page.saveAction, `${name} saves`, 'module');
        break;
    }
  }
  // The door checks a save against the fields of its form, so it must know which form is meant.
  for (const id of twice(pages.flatMap((page) => (page.view === 'form' ? [page.saveAction] : [])))) say(`two forms save with the action "${id}"; give each its own`);

  for (const id of twice(actions.map((one) => one.id))) say(`two actions have the id "${id}"`);
  for (const one of actions) {
    const name = `the action "${one.label}"`;
    permission(one.access, name);
    if (one.on !== 'module' && !resource) say(`${name} works on a row, but the module has no resource`);
    if (!resource) for (const need of one.needs ?? []) say(`${name} needs "${need}" of a source, but the module has no resource`);
    if (resource) for (const { key } of conditionsOf(one)) field(key, `${name} depends on "${key}"`);
    for (const item of one.input ?? []) {
      const asked = typeof item === 'string' ? field(item, `${name} asks for "${item}"`) : item;
      if (asked?.kind === 'lines' || asked?.kind === 'trend') say(`${name} asks for "${asked.key}", but a field of kind ${asked.kind} cannot be typed`);
    }
  }

  for (const id of twice(widgets.map((widget) => widget.id))) say(`two widgets have the id "${id}"`);
  for (const widget of widgets) permission(widget.access, `the widget "${widget.title}"`);
}

/** Every problem at once, one sentence each; an empty list when all fits. */
export function problemsOf(modules: readonly AdminModule[], roles: readonly Role[]): string[] {
  const problems: string[] = [];
  for (const id of twice(modules.map((module) => module.id))) problems.push(`${id}: two modules have this id`);
  for (const one of new Set(modules)) checkModule(one, (sentence) => problems.push(`${one.id}: ${sentence}`));

  for (const id of twice(roles.map((role) => role.id))) problems.push(`two roles have the id "${id}"`);
  const declared = new Set(modules.flatMap((module) => module.access.permissions.map(({ id }) => id)));
  const ids = new Set(modules.map((module) => module.id));
  for (const role of roles) {
    for (const grant of role.grants) {
      const owner = grant.split('.')[0] ?? '';
      if (grant === '*' || declared.has(grant) || (grant === `${owner}.*` && ids.has(owner))) continue;
      // A grant left behind by a module that was taken out grants nothing and may stay. A slip of the pen may not.
      const meant = nearest(owner, ids);
      if (!ids.has(owner) && !meant) continue;
      if (grant === `${owner}.*`) problems.push(`the role "${role.label}" grants "${grant}", but there is no such module${meant}`);
      else problems.push(`the role "${role.label}" grants "${grant}", but no module declares that permission${nearest(grant, declared)}`);
    }
  }
  return problems;
}
