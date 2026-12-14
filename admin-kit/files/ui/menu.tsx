'use client';

import { useCallback, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from 'react';

import type { IconName } from '../admin-types';
import { Icon } from './icon';

const GAP = 4;
const EDGE = 8;

/* ── A box that hangs on a control ──────────────────────────────────────────────────────────────────────────────── */

export type HangingProps = {
  anchor: RefObject<HTMLElement | null>;
  /** Must keep its identity between renders. */
  onClose(): void;
  /** `start`: their left edges meet; `end`: their right edges; `side`: to the right of the anchor, centred. */
  align?: 'start' | 'end' | 'side';
  className?: string;
  children: ReactNode;
};

/**
 * A small box in the browser's top layer, so no scrolling parent can clip it. It hangs under its anchor, turns over
 * at the lower edge of the screen, follows the anchor when something scrolls, and goes when the anchor is out of sight
 * or someone presses elsewhere.
 */
export function Hanging({ anchor, onClose, align = 'start', className = '', children }: HangingProps) {
  const box = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = box.current;
    const from = anchor.current;
    if (!el || !from) return undefined;
    // Older browsers without popovers still get a fixed box, only not above everything.
    el.showPopover?.();

    const put = () => {
      const a = from.getBoundingClientRect();
      const wide = document.documentElement.clientWidth;
      const high = window.innerHeight;
      if (a.bottom < 0 || a.top > high) return onClose();
      el.style.maxHeight = '';
      const { offsetWidth: w, offsetHeight: h } = el;
      let left = align === 'end' ? a.right - w : a.left;
      let top = a.bottom + GAP;
      if (align === 'side') {
        left = a.right + GAP;
        top = a.top + (a.height - h) / 2;
      } else {
        const below = high - EDGE - top;
        const above = a.top - GAP - EDGE;
        const over = h > below && above > below;
        el.style.maxHeight = `${Math.max(96, over ? above : below)}px`;
        if (over) top = a.top - GAP - Math.min(h, above);
      }
      el.style.left = `${Math.max(EDGE, Math.min(left, wide - w - EDGE))}px`;
      el.style.top = `${Math.max(EDGE, top)}px`;
      return undefined;
    };
    const elsewhere = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!el.contains(target) && !from.contains(target)) onClose();
    };

    put();
    window.addEventListener('scroll', put, { capture: true, passive: true });
    window.addEventListener('resize', put);
    document.addEventListener('pointerdown', elsewhere, true);
    return () => {
      window.removeEventListener('scroll', put, { capture: true });
      window.removeEventListener('resize', put);
      document.removeEventListener('pointerdown', elsewhere, true);
    };
  }, [anchor, align, onClose]);

  return (
    <div
      ref={box}
      popover="manual"
      // What happens in here must not count as a press on the row or the card that drew it.
      onClick={(event) => event.stopPropagation()}
      className={`adm-in adm-scroll fixed inset-auto m-0 p-0 rounded-adm bg-adm-raised text-adm-body shadow-adm ${className}`}
    >
      {children}
    </div>
  );
}

/* ── A menu ─────────────────────────────────────────────────────────────────────────────────────────────────────── */

export type MenuItem = {
  id: string;
  label: string;
  icon?: IconName;
  danger?: boolean;
  /** Runs after the menu has closed and given the focus back, so a layer it opens can do the same later. */
  onSelect(): void;
};

/** One choice out of a few, in a row. Choosing keeps the menu open, so the effect can be seen. */
export type MenuChoice = {
  id: string;
  label: string;
  value: string;
  options: readonly { value: string; label: string }[];
  onChoose(value: string): void;
};

export type MenuProps = {
  /** What the button is for, read out. */
  label: string;
  /** Groups of entries with a line between them; an empty group is left out. */
  groups: readonly (readonly (MenuItem | MenuChoice)[])[];
  /** What the button shows. */
  face: ReactNode;
  faceClass: string;
  align?: 'start' | 'end';
  /** Stands above the entries and is not one of them. */
  head?: ReactNode;
};

const ENTRY = '[role^="menuitem"]';

/** A button with a menu, by the keyboard rules of the ARIA authoring practices. */
export function Menu({ label, groups, face, faceClass, align = 'end', head }: MenuProps) {
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const typed = useRef({ text: '', at: 0 });
  const id = useId();
  /** Where the focus goes when it opens: a press with the mouse marks no entry yet. */
  const [opened, setOpened] = useState<'first' | 'last' | 'none' | null>(null);

  const drop = useCallback(() => setOpened(null), []);
  const close = () => {
    button.current?.focus();
    setOpened(null);
  };

  const entries = (): HTMLElement[] => [...(list.current?.querySelectorAll<HTMLElement>(ENTRY) ?? [])];

  // The box shows itself in its own layout effect, which runs before this one: only then can an entry take the focus.
  useLayoutEffect(() => {
    if (!opened) return;
    const all = [...(list.current?.querySelectorAll<HTMLElement>(ENTRY) ?? [])];
    const target = opened === 'first' ? all[0] : opened === 'last' ? all.at(-1) : list.current;
    target?.focus({ preventScroll: true });
  }, [opened]);

  const onKeyDown = (event: KeyboardEvent) => {
    event.stopPropagation();
    const all = entries();
    const here = all.indexOf(document.activeElement as HTMLElement);
    const to = (index: number) => {
      event.preventDefault();
      all.at(index % all.length)?.focus();
    };
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') to(here + 1);
    else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') to(here < 0 ? -1 : here - 1);
    else if (event.key === 'Home' || event.key === 'PageUp') to(0);
    else if (event.key === 'End' || event.key === 'PageDown') to(-1);
    else if (event.key === 'Escape') {
      event.preventDefault();
      close();
    } else if (event.key === 'Tab') {
      // Tab leaves the menu: the focus goes back to the button first, and the browser moves on from there.
      close();
    } else if (event.key.length === 1 && event.key !== ' ' && !event.metaKey && !event.ctrlKey && !event.altKey) {
      const text = event.timeStamp - typed.current.at > 600 ? event.key : typed.current.text + event.key;
      typed.current = { text, at: event.timeStamp };
      const from = text.length > 1 ? Math.max(here, 0) : here + 1;
      const order = [...all.slice(from), ...all.slice(0, from)];
      order.find((entry) => entry.textContent?.trim().toLocaleLowerCase().startsWith(text.toLocaleLowerCase()))?.focus();
    }
  };

  const filled = groups.filter((group) => group.length > 0);
  const entryClass =
    'flex w-full items-center gap-2.5 rounded-[calc(var(--adm-radius)*0.75)] px-2 text-left text-[13px] leading-none outline-none focus:bg-adm-sunk focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(color:--adm-focus)';

  return (
    <>
      <button
        ref={button}
        type="button"
        id={`${id}b`}
        aria-haspopup="menu"
        aria-expanded={opened !== null}
        aria-controls={opened ? `${id}m` : undefined}
        onClick={(event) => {
          event.stopPropagation();
          // `detail` counts the presses of a pointer; a key gives 0.
          setOpened(opened ? null : event.detail === 0 ? 'first' : 'none');
        }}
        onKeyDown={(event) => {
          // The keys this button answers are not also the list's or the row's it stands in.
          if (event.key === 'Enter' || event.key === ' ') event.stopPropagation();
          if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
          event.stopPropagation();
          event.preventDefault();
          setOpened(event.key === 'ArrowDown' ? 'first' : 'last');
        }}
        // `relative` holds the hidden words: in a table that scrolls by itself they would widen the page.
        className={`relative ${faceClass}`}
      >
        {/* As text and not as `aria-label`, so a translating browser translates it too. */}
        <span className="adm-sr">{label}</span>
        <span aria-hidden="true" className="contents">{face}</span>
      </button>
      {opened ? (
        <Hanging anchor={button} onClose={drop} align={align} className="min-w-[184px] max-w-[min(320px,calc(100vw-16px))]">
          {head}
          <div ref={list} role="menu" id={`${id}m`} aria-labelledby={`${id}b`} tabIndex={-1} onKeyDown={onKeyDown} className="outline-none">
            {filled.map((group, g) => (
              <div key={group[0]?.id} role="group" className={`p-1 ${g > 0 || head ? 'border-t' : ''}`}>
                {group.map((entry) =>
                  'options' in entry ? (
                    <div key={entry.id} role="group" aria-label={entry.label} className="flex min-h-8 items-center justify-between gap-6 px-2 pointer-coarse:min-h-11">
                      <span aria-hidden="true" className="text-[12px] text-adm-muted">{entry.label}</span>
                      <span className="flex rounded-adm bg-adm-sunk p-0.5">
                        {entry.options.map((option) => (
                          <button
                            key={option.value}
                            type="button"
                            role="menuitemradio"
                            tabIndex={-1}
                            aria-checked={option.value === entry.value}
                            onClick={() => entry.onChoose(option.value)}
                            className="h-6 rounded-[calc(var(--adm-radius)*0.75)] px-2 text-[12px] leading-none text-adm-muted outline-none hover:text-adm-ink focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-(color:--adm-focus) aria-checked:bg-adm-surface aria-checked:font-medium aria-checked:text-adm-ink pointer-coarse:h-9 pointer-coarse:px-3"
                          >
                            {option.label}
                          </button>
                        ))}
                      </span>
                    </div>
                  ) : (
                    <button
                      key={entry.id}
                      type="button"
                      role="menuitem"
                      tabIndex={-1}
                      onPointerMove={(event) => {
                        if (event.pointerType === 'mouse' && document.activeElement !== event.currentTarget) event.currentTarget.focus({ preventScroll: true });
                      }}
                      onClick={() => {
                        close();
                        entry.onSelect();
                      }}
                      className={`${entryClass} h-8 pointer-coarse:h-11 ${entry.danger ? 'text-adm-bad' : 'text-adm-ink'}`}
                    >
                      {entry.icon ? <Icon name={entry.icon} size={14} className={entry.danger ? '' : 'text-adm-muted'} /> : null}
                      <span className="truncate">{entry.label}</span>
                    </button>
                  ),
                )}
              </div>
            ))}
          </div>
        </Hanging>
      ) : null}
    </>
  );
}
