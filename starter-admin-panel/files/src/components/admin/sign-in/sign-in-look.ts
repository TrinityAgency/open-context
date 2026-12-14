/**
 * Light or dark as this person chose it. It runs in two places, as a module (the island, on mount) and as the text of an
 * inline script (before the first paint), so it uses nothing from outside its own braces.
 *
 * The admin kit keeps the choice in this browser under `admin-look`; this door reads the same key and writes nothing. Without a
 * choice, a `data-theme` around the door says (a connected design system sets one; a theme of another name, "midnight", says
 * whether it is dark with `color-scheme`), and without that, the device. No comment inside: the function is sent as text.
 */
export function readTheme(root: Element | null): 'light' | 'dark' {
  let theme: unknown;
  try {
    theme = (JSON.parse(window.localStorage.getItem('admin-look') ?? '{}') || {}).theme;
  } catch {
    theme = undefined;
  }
  if (theme === 'light' || theme === 'dark') return theme;
  const around = root && root.parentElement ? root.parentElement.closest('[data-theme]') : null;
  const name = around ? around.getAttribute('data-theme') : null;
  if (name === 'dark' || name === 'light') return name;
  if (around) return window.getComputedStyle(around).colorScheme.includes('dark') ? 'dark' : 'light';
  return !!window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

/** Runs while the browser parses the page, as the first child of the door's `main`: no flash of the wrong look. */
export const LOOK_SCRIPT = `(function(){var r=document.currentScript.parentElement;r.dataset.theme=(${readTheme.toString()})(r)})()`;

/** The island's part: on mount, for a page that arrived without the inline script (after "Sign out" React runs none). */
export function applyTheme(from: Element | null): void {
  const main = from?.closest('main');
  if (main instanceof HTMLElement) main.dataset.theme = readTheme(main);
}
