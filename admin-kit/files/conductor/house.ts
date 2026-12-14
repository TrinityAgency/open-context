import type { Action, AdminModule, AdminUser, Context, Field, FormPage, Page, Role } from '../admin-types';
import type { ActionSpec } from '../frame';
import type { AdminLabels } from '../labels';
import type { TrailStore } from './conduct';
import { readTrail } from './trail';
import type { InTurn } from './turns';

/** A page with its path taken apart. */
export type Route = { page: Page; segments: readonly string[]; fixed: boolean };

/** An action with its input fields looked up. `form`: the page it saves, and it starts nowhere else. */
export type Step = { action: Action; fields: readonly Field[]; form: FormPage | null };

export type Installed = {
  module: AdminModule;
  href: string;
  fields: ReadonlyMap<string, Field>;
  routes: readonly Route[];
  /** The actions that can be done at all: one whose source lacks what it `needs` is not among them. */
  steps: ReadonlyMap<string, Step>;
};

/** Everything that is the same for every user. */
export type House = {
  title: string;
  base: string;
  locale: string;
  currency: string;
  timeZone: string;
  modules: readonly Installed[];
  roles: readonly Role[];
  trail: TrailStore;
  labels: AdminLabels;
  inTurn: InTurn;
};

const segmentsOf = (path: string): string[] => path.split('/').filter(Boolean);

/**
 * The fields an action asks for. Two pages add to it: a form saves every field of its own that can be typed, and a
 * board's move always needs the column the card was dropped on.
 */
function inputOf(action: Action, module: AdminModule, fields: ReadonlyMap<string, Field>): Field[] {
  const asked = new Map<string, Field>();
  for (const item of action.input ?? []) {
    const field = typeof item === 'string' ? fields.get(item) : item;
    if (field) asked.set(field.key, field);
  }
  for (const page of module.pages) {
    if (page.view === 'form' && page.saveAction === action.id) {
      for (const field of page.sections.flatMap((section) => section.fields)) if (field.edit) asked.set(field.key, field);
    }
    if (page.view === 'board' && page.moveAction === action.id) {
      const field = fields.get(page.groupBy);
      if (field) asked.set(field.key, { ...field, edit: { ...field.edit, required: true } });
    }
  }
  return [...asked.values()];
}

export function install(module: AdminModule, base: string): Installed {
  const fields = new Map((module.resource?.fields ?? []).map((field) => [field.key, field]));
  const { source } = module.resource ?? {};
  const actions = (module.actions ?? []).filter((action) => (action.needs ?? []).every((need) => source?.[need]));
  return {
    module,
    href: `${base}/${module.id}`,
    fields,
    routes: module.pages.map((page) => {
      const segments = segmentsOf(page.path);
      return { page, segments, fixed: !segments.some((part) => part.startsWith(':')) };
    }),
    steps: new Map(actions.map((action) => [action.id, {
      action,
      fields: inputOf(action, module, fields),
      form: module.pages.find((page): page is FormPage => page.view === 'form' && page.saveAction === action.id) ?? null,
    }])),
  };
}

/** The page at these segments. An exact word wins over a parameter: "/orders/board" is the board, not a record. */
export function routeAt({ routes }: Installed, segments: readonly string[]): { route: Route; params: Record<string, string> } | null {
  const rank = (route: Route): string => route.segments.map((part) => (part.startsWith(':') ? 1 : 0)).join('');
  const [route] = routes
    .filter((r) => r.segments.length === segments.length && r.segments.every((part, i) => part.startsWith(':') || part === segments[i]))
    .sort((a, b) => rank(a).localeCompare(rank(b)));
  if (!route) return null;
  const params = route.segments.flatMap((part, i) => (part.startsWith(':') ? [[part.slice(1), segments[i] ?? '']] : []));
  return { route, params: Object.fromEntries(params) };
}

/** A field without its `ref`: that names a module the user may know nothing of. What they may follow stands in `links`. */
export function fieldOut(field: Field): Field {
  const out = { ...field, ...(field.columns && { columns: field.columns.map(fieldOut) }) };
  delete out.ref;
  return out;
}

/** What the browser may know of an action. Named one by one, so nothing else can slip through. */
export function specOf({ action, fields }: Step): ActionSpec {
  const { id, label, icon, tone, on, when, confirm, prefill } = action;
  return { id, label, icon, tone, on, when, confirm, prefill, input: fields.map(fieldOut) };
}

/* ── One user's visit ───────────────────────────────────────────────────────────────────────────────────────────── */

export type Visit = {
  user: AdminUser;
  ctx: Context;
  can(permission: string): boolean;
  /**
   * The modules this user may read. Every answer is built from this list and never from `house.modules`, so a module
   * that is not theirs cannot be mentioned by accident.
   */
  modules: readonly Installed[];
  find(moduleId: string): Installed | undefined;
  opens(page: Page): boolean;
};

export function visit(house: House, user: AdminUser, now: string): Visit {
  const grants = new Set(house.roles.find((role) => role.id === user.role)?.grants);
  const can = (permission: string): boolean => grants.has('*') || grants.has(permission) || grants.has(`${permission.split('.')[0]}.*`);
  const modules = house.modules.filter(({ module }) => can(module.access.read));
  const opens = (page: Page): boolean => !page.access || can(page.access);
  // Who may open no page that shows the trail gets none from a widget or a custom page either. Whoever may do everything
  // sees every line, also those of a module that has been taken out since; everybody else those of their own modules.
  const readsTrail = modules.some(({ module }) => module.pages.some((page) => page.view === 'feed' && opens(page)));
  const trailOf = grants.has('*') ? null : modules.map(({ module }) => module.id);
  return {
    user,
    can,
    modules,
    opens,
    find: (moduleId) => modules.find(({ module }) => module.id === moduleId),
    ctx: {
      user,
      now,
      locale: house.locale,
      currency: house.currency,
      timeZone: house.timeZone,
      can,
      admin: {
        trail: { list: async (query) => (readsTrail ? readTrail(house.trail, query, trailOf) : { rows: [], total: 0 }) },
        roles: house.roles,
        modules: house.modules.map(({ module }) => ({ id: module.id, title: module.title, permissions: module.access.permissions })),
      },
    },
  };
}
