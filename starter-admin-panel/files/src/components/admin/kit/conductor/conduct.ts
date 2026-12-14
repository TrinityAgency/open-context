import type { ComponentType } from 'react';

import type { ActionResult, AdminModule, AdminUser, Query, Role, TrailEntry, Value } from '../admin-types';
import type { Address, Frame, Hit, Screen } from '../frame';
import { ADMIN_LABELS, type AdminLabels } from '../labels';
import { cleanBase } from './address';
import { problemsOf } from './check';
import { runAction } from './door';
import { install, visit, type House } from './house';
import { frameFor } from './nav';
import { screenAt, slotOf } from './screens';
import { searchAll } from './search';
import { memoryTrail } from './trail';
import { createTurns } from './turns';

/**
 * Where the audit trail is kept. The default keeps the last thousand lines in memory. `list` answers a `Query` as a
 * source does: `where.module` holds the modules this user may see, and `search` must also find an entry by the ids of its
 * `targets`, because a record's page asks for its own lines that way.
 */
export type TrailStore = {
  add(entry: TrailEntry): Promise<void>;
  list(query: Query): Promise<{ rows: readonly TrailEntry[]; total: number }>;
};

export type ConductOptions = {
  /** The name at the top of the navigation. */
  title: string;
  /** The path the admin lives under. Default "/admin". */
  base?: string;
  locale?: string;
  currency?: string;
  timeZone?: string;
  modules: readonly AdminModule[];
  roles: readonly Role[];
  trail?: TrailStore;
  labels?: Partial<AdminLabels>;
};

export type ActionCall = {
  module: string;
  action: string;
  ids: readonly string[];
  input: Readonly<Record<string, Value>>;
  /** What every row looked like when the person decided. A row that looks otherwise by now is left alone. */
  expect?: Readonly<Record<string, Value>>;
};

/**
 * The whole admin, with no React in it: a host asks it and draws the answer. Every answer is for one user. Addresses and
 * hrefs are full paths, base included ("/admin/orders"); `run` gives the `href` of its result back as one too.
 */
export type Conductor = {
  /** Where the admin lives, without a slash at the end: "/admin", or "" at the root. */
  readonly base: string;
  /** The texts given to `conduct()`; the hosts hand them to the screens. */
  readonly labels: Partial<AdminLabels>;
  frame(user: AdminUser, now?: string): Promise<Frame>;
  screen(user: AdminUser, address: Address, now?: string): Promise<Screen>;
  run(user: AdminUser, call: ActionCall, now?: string): Promise<ActionResult>;
  search(user: AdminUser, words: string, now?: string): Promise<Hit[]>;
  /** The component of a `custom` screen's `slot`. */
  component(slot: string): ComponentType<{ data: Value }> | null;
};

/** Puts the modules together. Whatever does not fit stops here, at the start, with one sentence for each problem. */
export function conduct(options: ConductOptions): Conductor {
  const problems = problemsOf(options.modules, options.roles);
  if (problems.length > 0) throw new Error(`The admin cannot start:\n${problems.map((sentence) => `- ${sentence}`).join('\n')}`);

  const base = cleanBase(options.base ?? '/admin');
  const house: House = {
    title: options.title,
    base,
    locale: options.locale ?? 'en',
    currency: options.currency ?? 'EUR',
    timeZone: options.timeZone ?? 'UTC',
    modules: options.modules.map((module) => install(module, base)),
    roles: options.roles,
    trail: options.trail ?? memoryTrail(),
    labels: { ...ADMIN_LABELS, ...options.labels },
    inTurn: createTurns(),
  };
  const components = new Map(options.modules.flatMap((module) => module.pages.flatMap((page) => (page.view === 'custom' ? [[slotOf(module.id, page.path), page.component] as const] : []))));
  const enter = (user: AdminUser, now = new Date().toISOString()) => visit(house, user, now);

  return {
    base,
    labels: options.labels ?? {},
    frame: async (user, now) => frameFor(house, enter(user, now)),
    screen: async (user, address, now) => screenAt(house, enter(user, now), address),
    run: async (user, call, now) => runAction(house, enter(user, now), call),
    search: async (user, words, now) => searchAll(enter(user, now), words),
    component: (slot) => components.get(slot) ?? null,
  };
}
