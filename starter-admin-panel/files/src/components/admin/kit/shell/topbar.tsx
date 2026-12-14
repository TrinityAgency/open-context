'use client';

import type { Screen } from '../frame';
import { useAdmin } from '../ui/context';
import { Icon } from '../ui/icon';
import { Menu } from '../ui/menu';
import { buttonClass, IconButton, Initials, Key } from '../ui/primitives';
import type { Look, SetLook } from './look';
import { NavRow, type Where } from './nav';
import { fill } from './text';
import { paletteKeys, useApple } from './use-apple';

/** The admin's name with its first letter; only the letter where there is no room for the name. */
export function Brand({ bare = false }: { /** Without the link, inside the drawer's head. */ bare?: boolean }) {
  const { frame, Link } = useAdmin();
  const inside = (
    <>
      <span aria-hidden="true" className="inline-flex size-6 shrink-0 items-center justify-center rounded-adm bg-adm-ink font-adm-heading text-[13px] leading-none font-semibold text-adm-surface">
        {frame.title.trim().charAt(0).toUpperCase()}
      </span>
      <span className="min-w-0 truncate font-adm-heading text-[14px] leading-6 font-semibold text-adm-ink lg:group-data-[nav=rail]/adm:sr-only">{frame.title}</span>
    </>
  );
  const look = 'flex min-w-0 items-center gap-2.5';
  return bare ? <span className={look}>{inside}</span> : <Link href={frame.base || '/'} className={look}>{inside}</Link>;
}

/** The way back up: each step is a link but the last, which is this page. */
export function Crumbs({ screen }: { screen: Screen }) {
  const { labels, Link } = useAdmin();
  return (
    <nav aria-label={labels.shellCrumbs} className="-ml-1 min-w-0">
      <ol className="flex min-w-0 items-center gap-1 text-[13px] leading-5">
        {screen.crumbs.map((crumb, index) => {
          const isLast = index === screen.crumbs.length - 1;
          // Alone, it only repeats the title under it, so it keeps quiet until the title has scrolled away.
          const loud = isLast && index > 0;
          return (
            <li key={`${crumb.title}${index}`} className={`flex items-center gap-1 ${isLast ? 'min-w-0' : 'shrink-0'}`}>
              {index > 0 ? <Icon name="chevron-right" size={12} className="text-adm-muted" /> : null}
              {crumb.href && !isLast ? (
                <Link href={crumb.href} className="rounded-adm px-1 text-adm-muted hover:text-adm-ink">{crumb.title}</Link>
              ) : (
                <span aria-current={isLast ? 'page' : undefined} className={`truncate px-1 ${loud ? 'font-medium text-adm-ink' : 'text-adm-muted'}`}>{crumb.title}</span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/** One step back: to where this page hangs. Nothing for a page that hangs on nothing. */
export function StepUp({ screen, className }: { screen: Screen; className: string }) {
  const { Link } = useAdmin();
  const up = screen.crumbs.slice(0, -1).findLast((crumb) => crumb.href !== null);
  return up?.href ? (
    <Link href={up.href} className={`inline-flex min-w-0 items-center gap-1.5 rounded-adm ${className}`}>
      <Icon name="arrow-left" size={14} className="text-adm-muted" />
      <span className="truncate">{up.title}</span>
    </Link>
  ) : null;
}

function UserMenu({ look, setLook }: { look: Look; setLook: SetLook }) {
  const { frame, labels, signOut } = useAdmin();
  const { user } = frame;
  return (
    <Menu
      label={fill(labels.shellAccount, { name: user.name })}
      face={<Initials name={user.name} size={28} />}
      faceClass="inline-flex size-8 shrink-0 items-center justify-center rounded-full pointer-coarse:size-10"
      head={
        <div className="px-3 py-2.5">
          <p className="flex items-baseline justify-between gap-4">
            <span className="truncate font-semibold text-adm-ink">{user.name}</span>
            <span className="shrink-0 text-[12px] text-adm-muted">{user.roleLabel}</span>
          </p>
          <p className="truncate text-[12px] text-adm-muted">{user.email}</p>
        </div>
      }
      groups={[
        [
          {
            id: 'theme', label: labels.themeLabel, value: look.theme, onChoose: (value) => setLook({ theme: value === 'light' || value === 'dark' ? value : 'system' }),
            options: [{ value: 'system', label: labels.themeSystem }, { value: 'light', label: labels.themeLight }, { value: 'dark', label: labels.themeDark }],
          },
          {
            id: 'density', label: labels.themeDensity, value: look.density, onChoose: (value) => setLook({ density: value === 'compact' ? 'compact' : 'comfortable' }),
            options: [{ value: 'comfortable', label: labels.themeComfortable }, { value: 'compact', label: labels.themeCompact }],
          },
          {
            id: 'keys', label: labels.shellKeys, value: look.keys ? 'on' : 'off', onChoose: (value) => setLook({ keys: value === 'on' }),
            options: [{ value: 'on', label: labels.fieldOn }, { value: 'off', label: labels.fieldOff }],
          },
        ],
        signOut ? [{ id: 'out', label: labels.shellSignOut, icon: 'log-out', onSelect: signOut }] : [],
      ]}
    />
  );
}

export type TopbarProps = { screen: Screen; where: Where; row: boolean; look: Look; setLook: SetLook; onMenu(): void; onSearch(): void };

/** Where you are, the search, and you. With `row` the navigation stands in it too. */
export function Topbar({ screen, where, row, look, setLook, onMenu, onSearch }: TopbarProps) {
  const { frame, labels, pending, Link } = useAdmin();
  const apple = useApple();
  return (
    <header className="sticky top-0 z-20 flex h-12 shrink-0 items-center gap-2 border-b bg-adm-surface px-2 sm:px-4 lg:gap-4 lg:px-6">
      {/* It creeps while a page is on its way and fades where it stands when the page is there. */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-0 h-0.5 origin-left bg-adm-brand ${pending ? 'scale-x-90 opacity-100 [transition:transform_8s_cubic-bezier(0.1,0.7,0.1,1),opacity_140ms_120ms]' : 'scale-x-0 opacity-0 [transition:opacity_140ms,transform_0s_140ms]'}`}
      />
      <div className="flex min-w-0 flex-1 items-center gap-1 lg:hidden">
        <IconButton icon="menu" label={labels.shellMenu} aria-haspopup="dialog" onClick={onMenu} />
        {screen.crumbs.length > 1 ? (
          <StepUp screen={screen} className="h-10 pr-2 font-medium text-adm-ink" />
        ) : (
          <Link href={frame.base || '/'} className="truncate font-adm-heading text-[14px] font-semibold text-adm-ink">{frame.title}</Link>
        )}
      </div>
      <div className="hidden min-w-0 flex-1 items-center gap-4 lg:flex">
        {row ? (
          <>
            <Brand />
            <NavRow key={frame.nav.map((group) => `${group.title}:${group.items.map((item) => item.title).join()}`).join()} where={where} />
          </>
        ) : (
          <Crumbs screen={screen} />
        )}
      </div>
      <IconButton icon="search" label={labels.paletteOpen} aria-haspopup="dialog" onClick={onSearch} className="sm:hidden" />
      <button
        type="button"
        aria-haspopup="dialog"
        aria-keyshortcuts="Control+K Meta+K"
        onClick={onSearch}
        className={`${buttonClass('neutral')} w-[220px] justify-start! pr-1.5! pl-2.5! font-normal! text-adm-muted! max-sm:hidden ${row ? 'lg:w-auto xl:w-[220px]' : ''}`}
      >
        <Icon name="search" size={14} />
        <span className={`flex-1 text-left ${row ? 'lg:sr-only xl:not-sr-only' : ''}`}>{labels.paletteOpen}</span>
        <span aria-hidden="true" className="flex gap-0.5">
          {paletteKeys(apple, labels).map((key) => <Key key={key}>{key}</Key>)}
        </span>
      </button>
      <UserMenu look={look} setLook={setLook} />
    </header>
  );
}
