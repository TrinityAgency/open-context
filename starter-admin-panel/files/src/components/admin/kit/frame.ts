/**
 * The seam between the conductor (what there is, who may see it) and the screens (how it looks).
 *
 * Everything here except `AdminActs` is plain JSON, so a Next server can resolve a page and hand it to the browser.
 * The conductor produces a `Frame` (the shell around every page) and a `Screen` (one page with its data); the shell and
 * the views read nothing else. `AdminActs` is what a host gives the screens to act with.
 */
import type { ComponentType, ReactNode } from 'react';

import type {
  Action, ActionResult, AdminUser, BoardPage, CalendarPage, CalendarSpan, FeedPage, Field, FormPage, IconName, ListPage, MatrixPage,
  Panel, PanelData, Permission, Query, Range, RecordPage, Role, Row, Tone, TrailEntry, Value,
} from './admin-types';

/* ── The shell ──────────────────────────────────────────────────────────────────────────────────────────────────── */

export type NavItem = {
  id: string;
  title: string;
  icon: IconName;
  /** Full path, base included. */
  href: string;
  badge?: { value: number; label: string; tone: Tone };
  /** The module's other pages that have no parameter ("/roles"). */
  children?: { title: string; href: string }[];
};

export type NavGroup = { title: string | null; items: NavItem[] };

/** One line in the command palette. `run` opens an action's form or runs it; `href` opens a page. */
export type Command = {
  id: string;
  title: string;
  group: string;
  icon: IconName;
  /** More words it is found by. */
  words?: string;
} & ({ href: string } | { run: { module: string; action: ActionSpec } });

export type Frame = {
  title: string;
  /** The path the admin lives under, without a trailing slash: "/admin". */
  base: string;
  locale: string;
  currency: string;
  timeZone: string;
  now: string;
  user: AdminUser & { roleLabel: string };
  nav: NavGroup[];
  commands: Command[];
};

/* ── One page ───────────────────────────────────────────────────────────────────────────────────────────────────── */

/** An action as the browser knows it: everything but `run`, its input fields looked up. */
export type ActionSpec = Omit<Action, 'run' | 'input' | 'access' | 'needs'> & { input: Field[] };

export type ResourceSpec = { one: string; many: string; fields: Field[]; titleKey: string; searchable: boolean };

/**
 * A row ready to draw. `row` holds the fields this screen shows or its forms start from, and no others. `links` maps a field key to the full path of the record it refers to (only where that module is
 * installed and readable); `allowed` lists the ids of the row actions this user may run on this row now.
 */
export type ScreenRow = { row: Row; href: string | null; links: Record<string, string>; allowed: string[] };

export type PanelSpec = Omit<Panel, 'load' | 'href'> & {
  /** Full path. */
  href?: string;
  /** Which module brought it (overview only). */
  module?: { id: string; title: string; icon: IconName };
  data: PanelData | { kind: 'failed'; message: string };
};

type Head = {
  module: { id: string; title: string; icon: IconName; href: string } | null;
  title: string;
  text?: string;
  crumbs: { title: string; href: string | null }[];
  /** The module's pages without a parameter, shown as tabs under the title when there is more than one. */
  siblings: { title: string; href: string; current: boolean }[];
  /** Actions on the whole module. */
  actions: ActionSpec[];
};

export type Screen =
  | (Head & { view: 'overview'; range: Range; panels: PanelSpec[] })
  | (Head & { view: 'list'; page: Omit<ListPage, 'view'>; resource: ResourceSpec; query: Query; tab: string | null; counts: Record<string, number>; rows: ScreenRow[]; total: number; rowActions: ActionSpec[] })
  | (Head & { view: 'record'; page: Omit<RecordPage, 'view'>; resource: ResourceSpec; record: ScreenRow; rowActions: ActionSpec[]; trail: TrailEntry[] })
  | (Head & { view: 'board'; page: Omit<BoardPage, 'view'>; resource: ResourceSpec; rows: ScreenRow[]; /** More than `rows` when the board could not hold them all: then its sums are not the whole. */ total: number; rowActions: ActionSpec[]; move: ActionSpec | null })
  | (Head & {
    view: 'calendar'; page: Omit<CalendarPage, 'view'>; resource: ResourceSpec;
    /** What is shown: the page's first span, or the one the address names and the page offers. */
    span: CalendarSpan;
    /** YYYY-MM: of the month shown, or of the day. */
    month: string;
    /** YYYY-MM-DD: the day shown, or the one a week is around; today in the admin's time zone when the address names none. */
    day: string;
    /** For a week or a day also the day before and after: the conductor cuts days in UTC, the view places them by the zone. */
    rows: ScreenRow[];
    /** True when there may be more in what is shown than is sent. */
    capped: boolean;
  })
  | (Head & { view: 'metrics'; range: Range; ranges: Range[]; panels: PanelSpec[] })
  | (Head & { view: 'form'; sections: FormPage['sections']; values: Record<string, Value>; save: ActionSpec | null })
  | (Head & { view: 'matrix'; page: Omit<MatrixPage, 'view'>; roles: Role[]; modules: { id: string; title: string; icon: IconName; permissions: Permission[] }[] })
  | (Head & { view: 'feed'; page: Omit<FeedPage, 'view'>; entries: (TrailEntry & { hrefs: (string | null)[] })[]; total: number; query: Query })
  | (Head & { view: 'custom'; data: Value; /** The host draws the module's own component here. */ slot: string })
  /** Nothing at this path, or nothing this user may know of: the two look the same on purpose. */
  | (Head & { view: 'missing' })
  | (Head & { view: 'failed'; message: string });

export type ScreenOf<V extends Screen['view']> = Extract<Screen, { view: V }>;

/* ── What a list, a board or a metrics page keeps in the address ────────────────────────────────────────────────── */

/**
 * The query string, the same in both hosts: q (search), tab, sort ("-placedAt"), page, range, month, span and day (a calendar's), and f.<field> for a
 * filter ("f.status=paid,refunded"). conductor/address.ts reads and writes it.
 */
export type Address = { path: string; query: Record<string, string> };

/* ── What the screens act with ──────────────────────────────────────────────────────────────────────────────────── */

export type Hit = { id: string; title: string; note: string; module: string; icon: IconName; href: string };

export type LinkProps = { href: string; children?: ReactNode; className?: string; 'aria-current'?: 'page' | undefined; 'aria-label'?: string; title?: string; onClick?: () => void };

/** A host implements this once; the screens get it from `useAdmin()`. */
export type AdminActs = {
  /** The address on screen now. */
  address: Address;
  /** True while a page is on its way. */
  pending: boolean;
  Link: ComponentType<LinkProps>;
  go(href: string): void;
  /** Change the query of this page ('' or null removes a key); resets `page` unless it is the key changed. */
  setQuery(patch: Record<string, string | null>): void;
  /**
   * Run an action through the door. After an `ok` the page is loaded again. `expect` is what the rows looked like when
   * the person decided (the column a card was dragged from): if a row says otherwise by now, the door refuses.
   */
  run(call: { module: string; action: string; ids: string[]; input: Record<string, Value>; expect?: Record<string, Value> }): Promise<ActionResult>;
  /** Records of every readable module that match. */
  search(words: string): Promise<Hit[]>;
  signOut?: () => void;
};
