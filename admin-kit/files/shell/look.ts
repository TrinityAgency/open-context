'use client';

import { useState, useSyncExternalStore } from 'react';

import { keep } from './keep';

export type Theme = 'system' | 'light' | 'dark';
export type Density = 'comfortable' | 'compact';

/** How this person likes the admin: kept in this browser, the same in every admin on this site. */
type Choice = { theme: Theme; density: Density; /** The sidebar is collapsed to its icons. */ narrow: boolean; /** Shortcuts of a single key work (`/`, `j`). Who speaks to the computer or strikes keys by accident turns them off. */ keys: boolean };

export type Look = Choice & { /** The theme on screen, "system" resolved. */ shown: 'light' | 'dark' };

const KEY = 'admin-look';

/** What the server draws, knowing nothing about the browser. The inline script corrects it before the first paint. */
const FIRST: Look = { theme: 'system', density: 'comfortable', narrow: false, keys: true, shown: 'light' };

/**
 * Reads the look from the browser. It runs in two places, as a module and as the text of an inline script, so it must
 * not use anything from outside its own braces.
 *
 * "system" means: as the page around the admin says (a connected design system marks it with `data-theme`), and only
 * when nothing around says anything, as the device does.
 */
function readLook(root: Element | null, key: string, held: string | null): { theme: 'system' | 'light' | 'dark'; density: 'comfortable' | 'compact'; narrow: boolean; keys: boolean; shown: 'light' | 'dark' } {
  let kept: { theme?: unknown; density?: unknown; narrow?: unknown; keys?: unknown } = {};
  try {
    kept = JSON.parse(held ?? window.localStorage.getItem(key) ?? '{}') || {};
  } catch {
    kept = {};
  }
  const theme = kept.theme === 'light' || kept.theme === 'dark' ? kept.theme : 'system';
  let dark = theme === 'dark';
  if (theme === 'system') {
    const around = root && root.parentElement ? root.parentElement.closest('[data-theme]') : null;
    const name = around ? around.getAttribute('data-theme') : null;
    if (name === 'dark' || name === 'light') dark = name === 'dark';
    // A theme of another name ("midnight") says whether it is dark with `color-scheme`.
    else if (around) dark = window.getComputedStyle(around).colorScheme.includes('dark');
    else dark = !!window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  return { theme, density: kept.density === 'compact' ? 'compact' : 'comfortable', narrow: kept.narrow === true, keys: kept.keys !== false, shown: dark ? 'dark' : 'light' };
}

/** Runs while the browser still parses the page, as the first child of the admin's root: no flash of the wrong look. */
export const LOOK_SCRIPT = `(function(){var r=document.currentScript.parentElement,l=(${readLook.toString()})(r,${JSON.stringify(KEY)},null);r.dataset.theme=l.shown;r.dataset.density=l.density;if(l.narrow&&r.dataset.nav==="sidebar")r.dataset.nav="rail";if(!l.keys)r.dataset.keys="off"})()`;

export type SetLook = (patch: Partial<Choice>) => void;

function createLook() {
  let root: HTMLElement | null = null;
  let look = FIRST;
  // What was chosen on this page. It stands in for the browser's memory where that is closed to us.
  let held: string | null = null;
  const listeners = new Set<() => void>();

  const refresh = () => {
    const next = readLook(root, KEY, held);
    if (next.theme === look.theme && next.density === look.density && next.narrow === look.narrow && next.keys === look.keys && next.shown === look.shown) return;
    look = next;
    for (const listener of listeners) listener();
  };

  return {
    /** The ref of the admin's root. */
    attach(element: HTMLElement | null): (() => void) | undefined {
      root = element;
      if (!element) return undefined;
      refresh();
      // Before the paint, not with the next render: an admin drawn only in the browser has no inline script.
      element.dataset.theme = look.shown;
      element.dataset.density = look.density;
      if (!look.keys) element.dataset.keys = 'off';

      const device = window.matchMedia?.('(prefers-color-scheme: dark)');
      const others = () => {
        held = null;
        refresh();
      };
      const around = new MutationObserver(refresh);
      for (let up = element.parentElement; up; up = up.parentElement) around.observe(up, { attributes: true, attributeFilter: ['data-theme'] });
      device?.addEventListener('change', refresh);
      window.addEventListener('storage', others);
      return () => {
        around.disconnect();
        device?.removeEventListener('change', refresh);
        window.removeEventListener('storage', others);
        root = null;
      };
    },
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    get: (): Look => look,
    set(patch: Partial<Choice>): void {
      const { theme, density, narrow, keys } = { ...look, ...patch };
      held = JSON.stringify({ theme, density, narrow, keys });
      keep(KEY, held);
      refresh();
    },
  };
}

/** The look on screen, how to change it, and the ref that the admin's root needs for it. */
export function useLook(): { look: Look; setLook: SetLook; attach: (root: HTMLElement | null) => (() => void) | undefined } {
  const [store] = useState(createLook);
  const look = useSyncExternalStore(store.subscribe, store.get, () => FIRST);
  return { look, setLook: store.set, attach: store.attach };
}
