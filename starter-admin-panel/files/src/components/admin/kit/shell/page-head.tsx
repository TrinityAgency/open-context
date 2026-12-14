'use client';

import { useEffect, useRef } from 'react';

import type { ActionSpec, Screen } from '../frame';
import { useActionDesk } from '../ui/action-desk';
import { useAdmin } from '../ui/context';
import { Icon } from '../ui/icon';
import { Menu } from '../ui/menu';
import { Button, buttonClass } from '../ui/primitives';
import { fill } from './text';

// The path the last head stood for. Outside React, because a host may draw the whole admin anew for every page.
let lastPath: string | null = null;

/** The page's name, its sister pages, and what can be done with the whole of it. */
export function PageHead({ screen }: { screen: Screen }) {
  const { address, Link, labels } = useAdmin();
  const title = useRef<HTMLHeadingElement>(null);

  // After a step to another page the focus goes to its title, so a screen reader says where it is now. Not on the
  // first page, and not when only the filter or the tab of this one changed.
  useEffect(() => {
    const stepped = lastPath !== null && lastPath !== address.path;
    lastPath = address.path;
    if (stepped) title.current?.focus({ preventScroll: true });
  }, [address.path]);

  const { actions, siblings, module } = screen;
  return (
    <header className={`px-4 pt-5 sm:px-6 ${siblings.length > 1 ? '' : 'pb-4'}`}>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <h1 ref={title} tabIndex={-1} className="inline-block max-w-full font-adm-heading text-[20px] leading-7 font-semibold tracking-[-0.01em] text-balance text-adm-ink outline-offset-4 [overflow-wrap:anywhere]">
            {screen.title}
          </h1>
          {screen.text ? <p className="mt-0.5 max-w-[72ch] text-adm-muted">{screen.text}</p> : null}
        </div>
        {module && actions.length > 0 ? <HeadActions module={module.id} title={module.title} actions={actions} /> : null}
      </div>
      {siblings.length > 1 ? (
        <nav aria-label={fill(labels.shellPages, { name: module?.title ?? screen.title })} className="adm-scroll mt-3 -mr-4 -ml-4 px-4 [scrollbar-width:none] sm:-mr-6 sm:-ml-6 sm:px-6">
          <ul className="flex gap-5">
            {siblings.map((page) => (
              <li key={page.href}>
                <Link
                  href={page.href}
                  aria-current={page.current ? 'page' : undefined}
                  className={`relative flex h-9 items-center text-[13px] font-medium whitespace-nowrap focus-visible:-outline-offset-2 pointer-coarse:h-11 ${page.current ? 'text-adm-ink after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-adm-brand' : 'text-adm-muted hover:text-adm-ink'}`}
                >
                  {page.title}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
    </header>
  );
}

/** The first is what people come for; a second stands beside it; the rest is in a menu. A phone shows only the first. */
function HeadActions({ module, title, actions }: { module: string; title: string; actions: readonly ActionSpec[] }) {
  const desk = useActionDesk();
  const { labels } = useAdmin();
  const [first, second] = actions;
  if (!first) return null;
  const start = (action: ActionSpec) => desk.start({ module, action });
  const busy = (action: ActionSpec) => desk.running?.module === module && desk.running.action === action.id && desk.running.ids.length === 0;
  const item = (action: ActionSpec) => ({ id: action.id, label: action.label, icon: action.icon, danger: action.tone === 'danger', onSelect: () => start(action) });
  const beside = second !== undefined && actions.length === 2;
  const more = (rest: readonly ActionSpec[], className: string) => (
    <span className={className}>
      <Menu label={fill(labels.shellMoreFor, { name: title })} groups={[rest.map(item)]} face={<Icon name="more" />} faceClass={`${buttonClass('neutral', true)} aria-expanded:bg-adm-sunk`} />
    </span>
  );
  return (
    <div className="flex shrink-0 items-center gap-2">
      {beside ? (
        <span className="hidden sm:inline-flex">
          <Button icon={second.icon} tone={second.tone === 'danger' ? 'danger' : 'neutral'} busy={busy(second)} onClick={() => start(second)}>{second.label}</Button>
        </span>
      ) : null}
      {beside ? more(actions.slice(1), 'inline-flex sm:hidden') : actions.length > 2 ? more(actions.slice(1), 'inline-flex') : null}
      <Button icon={first.icon} tone={first.tone === 'danger' ? 'danger' : 'primary'} busy={busy(first)} onClick={() => start(first)}>{first.label}</Button>
    </div>
  );
}
