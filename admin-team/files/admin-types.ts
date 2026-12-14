/**
 * The admin vocabulary, version 1: what an admin module is, as data.
 *
 * A module declares its fields, pages, actions, widgets and permissions in these types; the admin kit draws them and
 * derives the navigation, the command palette, the overview, the roles and the audit trail. Every admin-* template
 * carries this file word for word, so each installs and typechecks alone.
 */
import type { ComponentType } from 'react';

export const ADMIN_VOCAB_VERSION = 1;

/* ── Values ─────────────────────────────────────────────────────────────────────────────────────────────────────── */

export type Tone = 'neutral' | 'good' | 'warn' | 'bad' | 'info';

export type Scalar = string | number | boolean | null;

/** What a row may hold: JSON only, so a row can travel from the server to the browser. Dates are ISO strings. */
export type Value = Scalar | readonly Value[] | { readonly [key: string]: Value };

export type Row = { readonly id: string; readonly [key: string]: Value };

/** How a number reads. `money` is in minor units (cents); `percent` is a ratio (0.125 is 12.5 %). */
export type NumberFormat = 'number' | 'money' | 'percent' | 'duration';

export type IconName =
  | 'alert' | 'archive' | 'arrow-down' | 'arrow-left' | 'arrow-right' | 'arrow-up' | 'bell' | 'board' | 'box'
  | 'calendar' | 'chart' | 'check' | 'chevron-down' | 'chevron-right' | 'clock' | 'close' | 'copy' | 'credit-card'
  | 'download' | 'edit' | 'external' | 'eye' | 'file' | 'filter' | 'flag' | 'globe' | 'grid' | 'home' | 'inbox'
  | 'key' | 'layers' | 'list' | 'lock' | 'log-out' | 'mail' | 'menu' | 'minus' | 'moon' | 'more' | 'phone' | 'plus'
  | 'receipt' | 'refresh' | 'search' | 'send' | 'settings' | 'shield' | 'sort' | 'star' | 'sun' | 'tag' | 'trash'
  | 'trend' | 'truck' | 'undo' | 'upload' | 'user' | 'users' | 'zap';

/* ── Fields ─────────────────────────────────────────────────────────────────────────────────────────────────────── */

/**
 * What a field holds, which decides how it is drawn, sorted, filtered and edited.
 * `person` is a name drawn with initials; `status` is one of `options`; `tags` is a list of `options` values or free
 * words; `progress` is a number out of `max`; `trend` is a list of numbers drawn as a line; `code` is an id or a key;
 * `lines` is a list of rows drawn as a small table with `columns`.
 */
export type FieldKind =
  | 'text' | 'longtext' | 'number' | 'money' | 'percent' | 'date' | 'datetime' | 'status' | 'person' | 'tags'
  | 'boolean' | 'progress' | 'trend' | 'email' | 'phone' | 'url' | 'code' | 'lines';

export type Option = {
  readonly value: string;
  readonly label: string;
  readonly tone?: Tone;
  /** No longer to be chosen: no form offers it, and a row that still holds it keeps its name (somebody who left, a service given up). */
  readonly retired?: boolean;
};

/** The rules a typed value must meet. Checked in the form and again before an action runs. */
export type EditRules = {
  readonly required?: boolean;
  readonly min?: number;
  readonly max?: number;
  readonly maxLength?: number;
  readonly placeholder?: string;
  readonly help?: string;
};

export type Field = {
  readonly key: string;
  readonly label: string;
  readonly kind: FieldKind;
  /** status and tags: the values it may take. */
  readonly options?: readonly Option[];
  /** number: what is counted, after the figure ("pcs"). */
  readonly unit?: string;
  /** progress: the full value; a number, or the key of another field on the row. */
  readonly max?: number | string;
  /** lines: the columns of the small table. */
  readonly columns?: readonly Field[];
  /** This value belongs to a record of another module: it becomes a link when that module is installed. */
  readonly ref?: { readonly module: string; readonly idKey: string };
  readonly sortable?: boolean;
  /** Offered as a filter above the list (status, tags and boolean fields). */
  readonly filterable?: boolean;
  /** Present: the field can be typed in a form. */
  readonly edit?: EditRules;
};

/* ── The source: where a module's rows come from ────────────────────────────────────────────────────────────────── */

export type Sort = { readonly key: string; readonly dir: 'asc' | 'desc' };

export type Query = {
  /** Free words, matched against the resource's `searchKeys`. */
  readonly search?: string;
  /** Field → the values it may have (any of them). */
  readonly where?: { readonly [key: string]: readonly Scalar[] };
  /** Only rows whose date field lies in this span of days, both included ("2026-06-01"). */
  readonly between?: { readonly key: string; readonly from: string; readonly to: string };
  readonly sort?: Sort;
  /** From 1. */
  readonly page?: number;
  readonly size?: number;
};

/**
 * The one thing you replace when a module meets your own data. Every function is async and may throw; the kit shows a
 * failed load as an error with a retry, and a failed action as a message. Leave out what your data does not allow: an
 * action that `needs` it is then not offered, so a source of `list` and `get` gives a module to read in.
 */
export type Source = {
  list(query: Query): Promise<{ readonly rows: readonly Row[]; readonly total: number }>;
  get(id: string): Promise<Row | null>;
  create?(values: Readonly<Record<string, Value>>): Promise<Row>;
  /**
   * `seen` is the row the action was decided on. If the stored row is another by now, change nothing and throw
   * `staleRecord(id)`: that is what keeps two people from refunding the same order twice.
   */
  update?(id: string, patch: Readonly<Record<string, Value>>, seen?: Row): Promise<Row>;
  remove?(id: string): Promise<void>;
};

/** Thrown by a source whose row changed since it was read. Known by its name, since every module has its own copy. */
export function staleRecord(id: string): Error {
  const error = new Error(`The record ${id} has changed since it was read`);
  error.name = 'StaleRecord';
  return error;
}

export type Resource = {
  /** "order", "orders": used in sentences ("3 orders selected"). */
  readonly one: string;
  readonly many: string;
  readonly fields: readonly Field[];
  /** The field that names a record: the title of its page and its line in the palette. */
  readonly titleKey: string;
  readonly searchKeys: readonly string[];
  /** The line under the title in the palette, which tells two records of one name apart. Absent: the first search key that is not the title. */
  readonly noteKey?: string;
  readonly source: Source;
};

/* ── Who is asking ──────────────────────────────────────────────────────────────────────────────────────────────── */

export type AdminUser = { readonly id: string; readonly name: string; readonly email: string; readonly role: string };

/** One line of the audit trail. The kit writes it after an action ran; nothing else writes it. */
export type TrailEntry = {
  readonly id: string;
  readonly at: string;
  readonly userId: string;
  readonly userName: string;
  readonly module: string;
  readonly moduleTitle: string;
  readonly action: string;
  readonly actionLabel: string;
  readonly targets: readonly { readonly id: string; readonly title: string }[];
  readonly summary: string;
  readonly tone: Tone;
};

/** A role as the kit holds it. `grants` are permission ids; `orders.*` grants a whole module, `*` everything. */
export type Role = { readonly id: string; readonly label: string; readonly grants: readonly string[] };

export type Permission = { readonly id: string; readonly label: string };

/** What every function of a module receives. */
export type Context = {
  readonly user: AdminUser;
  /** The moment of the request (ISO). Use it instead of the clock, so samples and tests stay still. */
  readonly now: string;
  /** How this admin writes money and dates, and by which clock: use them in sentences, so they match the page. */
  readonly locale: string;
  readonly currency: string;
  readonly timeZone: string;
  can(permission: string): boolean;
  /** What the whole admin holds: the trail, the roles and every module's permissions. For audit and team pages. */
  readonly admin: {
    readonly trail: { list(query: Query): Promise<{ readonly rows: readonly TrailEntry[]; readonly total: number }> };
    readonly roles: readonly Role[];
    readonly modules: readonly { readonly id: string; readonly title: string; readonly permissions: readonly Permission[] }[];
  };
};

/* ── Panels: figures and charts, on the overview and on metrics pages ───────────────────────────────────────────── */

export type PanelData =
  /** One figure. `delta` is a ratio against `compare`; `goodWhen` says which way is good news. */
  | { readonly kind: 'stat'; readonly value: number; readonly format: NumberFormat; readonly delta?: number; readonly compare?: string; readonly goodWhen?: 'up' | 'down'; readonly spark?: readonly number[] }
  /** Values over time or over categories; `area` and `line` for time, `bars` for counts. The first series leads. */
  | { readonly kind: 'area' | 'line' | 'bars'; readonly labels: readonly string[]; readonly series: readonly { readonly id: string; readonly label: string; readonly values: readonly number[] }[]; readonly format: NumberFormat; readonly stacked?: boolean }
  /** Parts of a whole. */
  | { readonly kind: 'split'; readonly items: readonly { readonly label: string; readonly value: number; readonly tone?: Tone }[]; readonly format: NumberFormat }
  /** A ranking: each bar against the largest. */
  | { readonly kind: 'rank'; readonly items: readonly { readonly label: string; readonly value: number; readonly note?: string; readonly href?: string }[]; readonly format: NumberFormat }
  /** Steps that lose people on the way. */
  | { readonly kind: 'funnel'; readonly steps: readonly { readonly label: string; readonly value: number }[] }
  /** A grid of intensities (weekday × hour). `values[row][col]`. */
  | { readonly kind: 'heat'; readonly rows: readonly string[]; readonly cols: readonly string[]; readonly values: readonly (readonly number[])[]; readonly format: NumberFormat }
  /** How far along. */
  | { readonly kind: 'meter'; readonly value: number; readonly max: number; readonly format: NumberFormat; readonly note?: string }
  /** The few records that need a look. `href` is inside the module ("/ord-1042"). */
  | { readonly kind: 'records'; readonly items: readonly { readonly id: string; readonly title: string; readonly note?: string; readonly value?: string; readonly tone?: Tone; readonly toneLabel?: string; readonly href?: string }[]; readonly empty: string };

/** Of the board's 12 columns: s takes 3, m 4, l 6, xl 8, full 12. Narrow screens stack them. */
export type PanelSize = 's' | 'm' | 'l' | 'xl' | 'full';

export type Range = '7d' | '30d' | '90d' | '12m';

export type Panel = {
  readonly id: string;
  readonly title: string;
  readonly size: PanelSize;
  /** Where the panel's title leads, inside the module. */
  readonly href?: string;
  readonly load: (ctx: Context & { readonly range: Range }) => Promise<PanelData>;
};

/** A panel the module brings to the overview. `weight` orders the board: lower comes first (default 50). */
export type Widget = Panel & { readonly weight?: number; readonly access?: string };

/* ── Actions: every write goes through one ──────────────────────────────────────────────────────────────────────── */

export type ActionContext = Context & {
  /** The rows the action was called on, read fresh; empty for an action on the whole module. */
  readonly rows: readonly Row[];
  /**
   * The values typed into the action's form, already checked against the fields' rules. A form that starts from a record
   * (`prefill`, a form page) sends only what was changed: write what is there and leave the rest alone.
   */
  readonly input: Readonly<Record<string, Value>>;
};

export type ActionResult =
  /** `summary` becomes the message and the line in the audit trail. `href` (inside the module) is opened next. */
  | { readonly ok: true; readonly summary: string; readonly href?: string }
  /**
   * Refuse before the first write. Once something is written, throw instead: then the kit looks what changed and puts it
   * into the audit trail.
   */
  | { readonly ok: false; readonly message: string; readonly fields?: Readonly<Record<string, string>> };

/** The row's field has one of these values. */
export type Condition = { readonly key: string; readonly in: readonly Scalar[] };

export type Action = {
  readonly id: string;
  readonly label: string;
  readonly icon?: IconName;
  readonly tone?: 'neutral' | 'primary' | 'danger';
  /** `module`: needs no row (New order). `row`: one. `rows`: one or many (also offered on a selection). */
  readonly on: 'module' | 'row' | 'rows';
  /** The permission it needs. There is no action without one. */
  readonly access: string;
  /** Offered, and allowed, only while the row meets this; a list means all of them. */
  readonly when?: Condition | readonly Condition[];
  readonly confirm?: { readonly title: string; readonly text: string };
  /** What it cannot do without: where the resource's source lacks one of these, the action is not there. */
  readonly needs?: readonly ('create' | 'update' | 'remove')[];
  /** Fields typed before it runs: keys of the resource's fields, or fields of its own. */
  readonly input?: readonly (string | Field)[];
  /** Start the form from the row's own values (an edit form). */
  readonly prefill?: boolean;
  readonly run: (ctx: ActionContext) => Promise<ActionResult>;
};

/* ── Pages ──────────────────────────────────────────────────────────────────────────────────────────────────────── */

type PageBase = {
  /** Inside the module: '' is its home, '/:id' a record, '/roles' a page of its own. */
  readonly path: string;
  readonly title: string;
  readonly text?: string;
  /** Beyond the module's own `access.read`. */
  readonly access?: string;
};

export type ListPage = PageBase & {
  readonly view: 'list';
  /** Field keys, in order; the first one names the row. On a phone the first three are shown. */
  readonly columns: readonly string[];
  /** `sort`: the order a tab opens in, where it is another than the page's (what waits: the nearest first; what is done: the latest). */
  readonly tabs?: readonly { readonly id: string; readonly label: string; readonly where?: Query['where']; readonly sort?: Sort }[];
  readonly sort?: Sort;
  readonly size?: number;
  readonly empty: { readonly title: string; readonly text: string };
};

export type RecordPage = PageBase & {
  readonly view: 'record';
  /** The field shown as the record's state, beside its title. */
  readonly statusKey?: string;
  /** The few figures at the top. */
  readonly highlights?: readonly string[];
  readonly sections: readonly { readonly title: string; readonly fields: readonly string[]; readonly aside?: boolean }[];
  /** A field of kind `lines` with `at`, `title`, `text` and `tone`: drawn as the record's history. */
  readonly historyKey?: string;
};

export type BoardPage = PageBase & {
  readonly view: 'board';
  /** A status field: one column per option, in order. */
  readonly groupBy: string;
  readonly card: { readonly title: string; readonly meta?: readonly string[]; readonly person?: string };
  /** A money or number field summed in each column's head. */
  readonly sum?: string;
  /** The action a moved card runs, with the new value in `input[groupBy]`. */
  readonly moveAction: string;
};

/** How much of the calendar one screen shows: a month of whole days, or a week or a day with its hours. */
export type CalendarSpan = 'month' | 'week' | 'day';

export type CalendarPage = PageBase & {
  readonly view: 'calendar';
  readonly startKey: string;
  readonly endKey?: string;
  readonly titleKey: string;
  readonly toneKey?: string;
  /** The spans the page offers; the first is what opens. Absent: a month alone. The address keeps the choice: `?span=week&day=2026-06-15`. */
  readonly spans?: readonly CalendarSpan[];
  /** The hours a week or a day draws, whole hours of the day (default 8 to 18). An entry outside them stretches the grid. */
  readonly hours?: { readonly from: number; readonly to: number };
  /**
   * Whose entry it is: a `status` field with `options` and `filterable`, the kit filters by options only. A day has a column
   * per option, a week a filter for one person or all, kept in the address as `f.<key>`.
   */
  readonly laneKey?: string;
  /** Fields of kind `number` holding minutes blocked before and after an entry (set-up, travel, clearing), drawn as a margin around it. */
  readonly blockedFromKey?: string;
  readonly blockedToKey?: string;
  /** Fields written under an entry's title as far as its height allows, and in full on a phone, as a board's card has them. */
  readonly meta?: readonly string[];
  /** The entries that wait for somebody (a request to answer): drawn with a dashed edge and their state in words. */
  readonly waiting?: Condition;
  /** Only these entries are drawn: a cancelled appointment takes no time, so it need not stand there. A list shows the others. */
  readonly where?: Query['where'];
};

export type MetricsPage = PageBase & {
  readonly view: 'metrics';
  readonly ranges?: readonly Range[];
  readonly panels: readonly Panel[];
};

export type FormPage = PageBase & {
  readonly view: 'form';
  readonly sections: readonly { readonly title: string; readonly text?: string; readonly fields: readonly Field[] }[];
  readonly load: (ctx: Context) => Promise<Readonly<Record<string, Value>>>;
  /** The action that saves. It may be run by whoever may open the page and holds its permission; its `input` is what was changed. */
  readonly saveAction: string;
};

/** Roles against permissions. Filled by the kit from the installed modules. */
export type MatrixPage = PageBase & { readonly view: 'matrix' };

/** A stream of events, newest first, grouped by day. Without `load` it reads the audit trail. */
export type FeedPage = PageBase & {
  readonly view: 'feed';
  readonly empty: { readonly title: string; readonly text: string };
};

export type CustomPage = PageBase & {
  readonly view: 'custom';
  readonly load?: (ctx: Context & { readonly params: Readonly<Record<string, string>> }) => Promise<Value>;
  readonly component: ComponentType<{ data: Value }>;
};

export type Page = ListPage | RecordPage | BoardPage | CalendarPage | MetricsPage | FormPage | MatrixPage | FeedPage | CustomPage;

/* ── The module ─────────────────────────────────────────────────────────────────────────────────────────────────── */

export type AdminModule = {
  /** Its place in the URL and the start of its permission ids: `orders` → /admin/orders, `orders.read`. */
  readonly id: string;
  readonly title: string;
  readonly icon: IconName;
  /** The heading it stands under in the navigation. Modules with the same group stand together. */
  readonly group?: string;
  /** One line: what it is for. */
  readonly text: string;
  readonly access: {
    /** Without this permission the module is not there: no link, no command, no page. */
    readonly read: string;
    readonly permissions: readonly Permission[];
  };
  readonly resource?: Resource;
  /** The first page is the module's home. */
  readonly pages: readonly [Page, ...Page[]];
  readonly actions?: readonly Action[];
  readonly widgets?: readonly Widget[];
  /** A small count beside its name in the navigation ("4 to ship"). */
  readonly badge?: (ctx: Context) => Promise<{ readonly value: number; readonly label: string; readonly tone?: Tone } | null>;
};

/** Gives an object literal the module type, with its errors at the line that is wrong. */
export function defineModule(module: AdminModule): AdminModule {
  return module;
}
