'use client';

import { createElement, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';

import type { AdminUser } from '../admin-types';
import { parseHref, patchQuery, toHref } from '../conductor/address';
import type { Conductor } from '../conductor/conduct';
import type { Address, AdminActs, Frame, LinkProps, Screen } from '../frame';
import type { AdminLabels } from '../labels';
import { AdminApp, type AdminLayout } from '../shell/admin-app';
import { AdminLoading } from '../shell/admin-loading';
import { useAdmin } from '../ui/context';

export type BrowserAdminProps = {
  /** Make it once, outside the component or in `useMemo`: a new one loads everything again. */
  admin: Conductor;
  user: AdminUser;
  /** A fixed moment (ISO), for samples whose dates must not age. Default: the clock. */
  now?: string;
  layout?: AdminLayout;
  labels?: Partial<AdminLabels>;
  /** Where to begin: "/admin/orders?tab=open". Default: the overview. */
  start?: string;
  /** Told every address the admin shows, as text. */
  onAddress?: (href: string) => void;
  /** Keep the address in the browser's own address bar, with back and forward. Off, the page's address never changes. */
  syncUrl?: boolean;
};

/* ── The tab: which page is shown, and which one is on its way ──────────────────────────────────────────────────── */

type Shown = { address: Address; frame: Frame; screen: Screen; admin: Conductor };
type TabState = { shown: Shown | null; pending: boolean };
type Visitor = { admin: Conductor; user: AdminUser; now?: string };

function openTab(first: Address) {
  let state: TabState = { shown: null, pending: true };
  let wanted = first;
  let turn = 0;
  const listeners = new Set<() => void>();
  const set = (next: TabState) => {
    state = next;
    for (const listener of listeners) listener();
  };
  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    state: () => state,
    /** The address asked for last, which may not be on display yet. */
    wanted: () => wanted,
    /** Resolves with the address now shown, or null when a newer one was asked for in the meantime. */
    async load({ admin, user, now = new Date().toISOString() }: Visitor, address: Address, whenMissing: 'say so' | 'overview'): Promise<Address | null> {
      turn += 1;
      const mine = turn;
      wanted = address;
      if (!state.pending) set({ ...state, pending: true });
      const [frame, found] = await Promise.all([admin.frame(user, now), admin.screen(user, address, now)]);
      let at = address;
      let screen = found;
      if (screen.view === 'missing' && whenMissing === 'overview') {
        at = { path: admin.base || '/', query: {} };
        screen = await admin.screen(user, at, now);
      }
      if (mine !== turn) return null;
      wanted = at;
      set({ shown: { address: at, frame, screen, admin }, pending: false });
      return at;
    },
  };
}

/* ── Links ──────────────────────────────────────────────────────────────────────────────────────────────────────── */

const linkWith = (newTabs: boolean) =>
  function TabLink({ onClick, ...props }: LinkProps) {
    const { go } = useAdmin();
    return (
      <a
        {...props}
        onClick={(event) => {
          onClick?.();
          // A second tab can only show what stands in the address bar; without that there is nothing to open.
          if (newTabs && (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)) return;
          event.preventDefault();
          go(props.href);
        }}
      />
    );
  };
const TabLink = linkWith(false);
const SyncedLink = linkWith(true);

/* ── The host ───────────────────────────────────────────────────────────────────────────────────────────────────── */

/**
 * The whole admin in this tab: the conductor runs here, with rows in memory or from your own API. For previews, demos
 * and tests. What runs here the visitor can read and change, so real permissions need the Next host.
 */
export function BrowserAdmin({ admin, user, now, layout, labels, start, onAddress, syncUrl = false }: BrowserAdminProps) {
  const [tab] = useState(() => openTab(parseHref(start ?? (admin.base || '/'))));
  const { shown, pending } = useSyncExternalStore(tab.subscribe, tab.state, tab.state);
  const top = useRef<HTMLDivElement>(null);

  // By its facts, not by its object: `user={{ … }}` written in place is a new object on every render.
  const { id, name, email, role } = user;
  const visitor = useMemo<Visitor>(() => ({ admin, user: { id, name, email, role }, now }), [admin, id, name, email, role, now]);

  const load = useCallback((address: Address, entry?: 'push' | 'replace') => {
    if (syncUrl && entry) window.history[entry === 'push' ? 'pushState' : 'replaceState'](null, '', toHref(address));
    return tab.load(visitor, address, 'say so');
  }, [tab, visitor, syncUrl]);

  // The first page, and the same page again whenever the modules or the user change. A page that went with its module
  // leaves the overview behind.
  useEffect(() => {
    const here = parseHref(`${window.location.pathname}${window.location.search}`);
    const first = tab.state().shown === null;
    const address = first && syncUrl ? here : tab.wanted();
    void tab.load(visitor, address, first ? 'say so' : 'overview').then((at) => {
      if (syncUrl && at && at !== address) window.history.replaceState(null, '', toHref(at));
    });
  }, [tab, visitor, syncUrl]);

  useEffect(() => {
    if (!syncUrl) return;
    const back = () => void load(parseHref(`${window.location.pathname}${window.location.search}`));
    window.addEventListener('popstate', back);
    return () => window.removeEventListener('popstate', back);
  }, [load, syncUrl]);

  const path = shown?.address.path;
  const lastPath = useRef(path);
  useEffect(() => {
    if (lastPath.current !== undefined && lastPath.current !== path && (top.current?.getBoundingClientRect().top ?? 0) < 0) top.current?.scrollIntoView();
    lastPath.current = path;
  }, [path]);

  const tell = useRef(onAddress);
  useEffect(() => {
    tell.current = onAddress;
  }, [onAddress]);
  const href = shown && toHref(shown.address);
  useEffect(() => {
    if (href !== null) tell.current?.(href);
  }, [href]);

  const acts = useMemo<AdminActs | null>(() => {
    if (!shown) return null;
    const moment = () => visitor.now ?? new Date().toISOString();
    return {
      address: shown.address,
      pending,
      Link: syncUrl ? SyncedLink : TabLink,
      go: (to) => void load(parseHref(to), 'push'),
      setQuery(patch) {
        const last = tab.wanted();
        // Typed on a page that is already on its way out.
        if (last.path !== shown.address.path) return;
        void load({ path: last.path, query: patchQuery(last.query, patch) }, 'q' in patch ? 'replace' : 'push');
      },
      async run(call) {
        const result = await visitor.admin.run(visitor.user, call, moment());
        if (result.ok) void (result.href === undefined ? load(tab.wanted()) : load(parseHref(result.href), 'push'));
        return result;
      },
      search: (words) => visitor.admin.search(visitor.user, words, moment()),
    };
  }, [shown, pending, visitor, load, tab, syncUrl]);

  const texts = useMemo(() => ({ ...admin.labels, ...labels }), [admin, labels]);
  if (!shown || !acts) return <AdminLoading layout={layout} labels={texts} />;
  const { frame, screen } = shown;
  const custom = screen.view === 'custom' ? shown.admin.component(screen.slot) : null;
  return (
    <div ref={top}>
      <AdminApp
        frame={frame}
        screen={screen}
        acts={acts}
        layout={layout}
        labels={texts}
        slot={custom && screen.view === 'custom' ? createElement(custom, { data: screen.data }) : undefined}
      />
    </div>
  );
}
