'use client';

import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';

import type { NavGroup, NavItem, Screen } from '../frame';
import { useAdmin } from '../ui/context';
import { Icon } from '../ui/icon';
import { Hanging } from '../ui/menu';
import { toneText } from '../ui/primitives';

/** What the page on screen is in the navigation: the module it belongs to, and the module's own page. */
export type Where = { item: string | null; page: string | null };

export function whereIs(screen: Screen, path: string, nav: readonly NavGroup[]): Where {
  const items = nav.flatMap((group) => group.items);
  const item = items.find((i) => i.id === screen.module?.id) ?? items.find((i) => i.href === path);
  return { item: item?.id ?? null, page: screen.siblings.find((page) => page.current)?.href ?? path };
}

/** "4 to ship" */
const badgeText = ({ value, label }: NonNullable<NavItem['badge']>, count: (n: number) => string) => `${count(value)} ${label}`;

/* ── The column: full, or only its icons ────────────────────────────────────────────────────────────────────────── */

/**
 * One list for the sidebar, the rail and the drawer, each of which puts its own `<nav>` around it. The rail is the sidebar with its words taken out by the root's
 * `data-nav`, so a collapsed sidebar is already narrow in the first paint.
 */
export function NavColumn({ where, onGo }: { where: Where; onGo?: () => void }) {
  const { frame, Link, format } = useAdmin();
  const list = useRef<HTMLDivElement>(null);
  const [tip, setTip] = useState<{ text: string; from: HTMLElement } | null>(null);
  const drop = useCallback(() => setTip(null), []);

  /** In the rail a name shows beside its icon, for the mouse and for the keyboard. */
  const offer = (target: EventTarget) => {
    if (!(target instanceof Element) || !list.current?.closest('[data-nav="rail"]') || onGo) return;
    const from = target.closest<HTMLElement>('[data-tip]');
    if (from) setTip((now) => (now?.from === from ? now : { text: from.dataset.tip ?? '', from }));
  };

  return (
    <div
      ref={list}
      onMouseOver={(event) => offer(event.target)}
      onMouseLeave={drop}
      onFocus={(event) => offer(event.target)}
      onBlur={drop}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && tip) {
          event.stopPropagation();
          drop();
        }
      }}
      className="adm-scroll min-h-0 flex-1 px-2 py-2"
    >
      {frame.nav.map((group, g) => (
        <div key={group.title ?? g} role={group.title ? 'group' : undefined} aria-label={group.title ?? undefined} className={g > 0 ? 'mt-4 lg:group-data-[nav=rail]/adm:mt-2 lg:group-data-[nav=rail]/adm:border-t lg:group-data-[nav=rail]/adm:pt-2' : ''}>
          {group.title ? <p aria-hidden="true" className="adm-label px-2 pb-1 lg:group-data-[nav=rail]/adm:hidden">{group.title}</p> : null}
          <ul className="flex flex-col gap-px">
            {group.items.map((item) => {
              const inside = item.id === where.item;
              const pages = inside ? (item.children ?? []) : [];
              const here = inside && !pages.some((page) => page.href === where.page);
              const badge = item.badge ? badgeText(item.badge, format.number) : null;
              return (
                <li key={item.id}>
                  <span data-tip={badge ? `${item.title}, ${badge}` : item.title} className="relative block">
                    <Link
                      href={item.href}
                      aria-current={here ? 'page' : undefined}
                      onClick={onGo}
                      className={`flex h-8 items-center gap-2.5 rounded-adm px-2 text-[13px] leading-none font-medium focus-visible:-outline-offset-2 pointer-coarse:h-11 lg:group-data-[nav=rail]/adm:h-9 lg:group-data-[nav=rail]/adm:justify-center lg:group-data-[nav=rail]/adm:px-0 ${here ? 'bg-adm-brand-tint text-adm-brand-ink' : inside ? 'text-adm-ink hover:bg-adm-sunk lg:group-data-[nav=rail]/adm:bg-adm-brand-tint lg:group-data-[nav=rail]/adm:text-adm-brand-ink' : 'text-adm-body hover:bg-adm-sunk hover:text-adm-ink'}`}
                    >
                      <Icon name={item.icon} className={here ? '' : inside ? 'lg:group-data-[nav=rail]/adm:text-adm-brand-ink' : 'text-adm-muted'} />
                      <span className="min-w-0 flex-1 truncate py-1 lg:group-data-[nav=rail]/adm:sr-only">{item.title}</span>
                      {item.badge ? (
                        <>
                          <span className="adm-sr">{badge}</span>
                          <span aria-hidden="true" title={badge ?? undefined} className={`text-[12px] font-medium lg:group-data-[nav=rail]/adm:hidden ${toneText[item.badge.tone]}`}>{format.number(item.badge.value)}</span>
                          <span aria-hidden="true" className={`absolute top-1.5 right-1.5 hidden size-1.5 rounded-full bg-current ring-2 ring-adm-alt lg:group-data-[nav=rail]/adm:block ${toneText[item.badge.tone]}`} />
                        </>
                      ) : null}
                    </Link>
                  </span>
                  {pages.length > 0 ? (
                    <ul className="my-px ml-[15px] flex flex-col border-l pl-[10px] lg:group-data-[nav=rail]/adm:hidden">
                      {pages.map((page) => {
                        const on = page.href === where.page;
                        return (
                          <li key={page.href} className="relative">
                            <Link
                              href={page.href}
                              aria-current={on ? 'page' : undefined}
                              onClick={onGo}
                              className={`flex h-7 items-center rounded-adm px-2 text-[13px] leading-none focus-visible:-outline-offset-2 pointer-coarse:h-10 ${on ? 'bg-adm-brand-tint font-medium text-adm-brand-ink' : 'text-adm-muted hover:bg-adm-sunk hover:text-adm-ink'}`}
                            >
                              <span className="truncate py-1">{page.title}</span>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      {tip ? <RailTip key={tip.text} from={tip.from} text={tip.text} onClose={drop} /> : null}
    </div>
  );
}

/** Says again what the link is already called, so a screen reader can pass over it. */
function RailTip({ from, text, onClose }: { from: HTMLElement; text: string; onClose(): void }) {
  const [anchor] = useState(() => ({ current: from }));
  return (
    <Hanging anchor={anchor} align="side" onClose={onClose} className="pointer-events-auto px-2.5 py-1.5 text-[12px] leading-4 font-medium whitespace-nowrap text-adm-ink">
      <span aria-hidden="true">{text}</span>
    </Hanging>
  );
}

/* ── The row on top ─────────────────────────────────────────────────────────────────────────────────────────────── */

const ROW_LINK = 'relative inline-flex h-12 shrink-0 items-center gap-1.5 px-2.5 text-[13px] leading-none font-medium whitespace-nowrap focus-visible:-outline-offset-4';
/** The place you are at, marked on the line the row stands on. */
const rowTone = (on: boolean) => (on ? 'text-adm-ink after:absolute after:inset-x-2.5 after:bottom-0 after:h-0.5 after:bg-adm-brand' : 'text-adm-muted hover:text-adm-ink');

function RowBadge({ badge }: { badge: NonNullable<NavItem['badge']> }) {
  const { format } = useAdmin();
  return (
    <>
      <span aria-hidden="true" title={badgeText(badge, format.number)} className={`text-[12px] ${toneText[badge.tone]}`}>{format.number(badge.value)}</span>
      <span className="adm-sr">{badgeText(badge, format.number)}</span>
    </>
  );
}

/** Every module in one row while they fit; then each group with a name becomes a list that opens under it. */
export function NavRow({ where }: { where: Where }) {
  const { frame, labels, Link } = useAdmin();
  const nav = useRef<HTMLElement>(null);
  /** The width the plain row needs; measured while it is drawn plain. */
  const needs = useRef(0);
  const [folded, setFolded] = useState(false);

  useLayoutEffect(() => {
    const el = nav.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const watch = new ResizeObserver(() => {
      if (el.dataset.folded === undefined) needs.current = el.scrollWidth;
      const next = needs.current > el.clientWidth + 1;
      // At once: the row must not be seen cut off before it folds.
      if (next !== (el.dataset.folded !== undefined)) flushSync(() => setFolded(next));
    });
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  return (
    <nav ref={nav} aria-label={labels.shellNav} data-folded={folded ? '' : undefined} className="flex h-12 min-w-0 flex-1 overflow-hidden">
      {frame.nav.map((group, g) =>
        folded && group.title && group.items.length > 1 ? (
          <RowGroup key={group.title} title={group.title} items={group.items} where={where} />
        ) : (
          <ul key={group.title ?? g} aria-label={group.title ?? undefined} className="flex">
            {group.items.map((item) => (
              <li key={item.id}>
                <Link href={item.href} aria-current={item.id === where.item ? 'page' : undefined} className={`${ROW_LINK} ${rowTone(item.id === where.item)}`}>
                  {item.title}
                  {item.badge ? <RowBadge badge={item.badge} /> : null}
                </Link>
              </li>
            ))}
          </ul>
        ),
      )}
    </nav>
  );
}

/** Links, not commands: a plain list that shows and hides, so each can be opened in a new tab. */
function RowGroup({ title, items, where }: { title: string; items: readonly NavItem[]; where: Where }) {
  const { Link } = useAdmin();
  const button = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const drop = useCallback(() => setOpen(false), []);
  return (
    <div
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          event.stopPropagation();
          button.current?.focus();
          drop();
        }
      }}
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) drop();
      }}
    >
      <button ref={button} type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={`${ROW_LINK} ${rowTone(items.some((item) => item.id === where.item))} aria-expanded:text-adm-ink`}>
        {title}
        <Icon name="chevron-down" size={12} />
      </button>
      {open ? (
        <Hanging anchor={button} onClose={drop} className="min-w-[200px] p-1">
          <ul>
            {items.map((item) => {
              const on = item.id === where.item;
              return (
                <li key={item.id}>
                  <Link href={item.href} aria-current={on ? 'page' : undefined} onClick={drop} className={`flex h-8 items-center gap-2.5 rounded-adm px-2 text-[13px] leading-none font-medium focus-visible:-outline-offset-2 pointer-coarse:h-11 ${on ? 'bg-adm-brand-tint text-adm-brand-ink' : 'text-adm-ink hover:bg-adm-sunk'}`}>
                    <Icon name={item.icon} className={on ? '' : 'text-adm-muted'} />
                    <span className="min-w-0 flex-1 truncate py-1">{item.title}</span>
                    {item.badge ? <RowBadge badge={item.badge} /> : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </Hanging>
      ) : null}
    </div>
  );
}
