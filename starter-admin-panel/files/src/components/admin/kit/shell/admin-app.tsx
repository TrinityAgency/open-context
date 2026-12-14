'use client';

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react';

import type { AdminActs, Frame, Screen } from '../frame';
import type { AdminLabels } from '../labels';
import { AdminProvider, useAdmin } from '../ui/context';
import { Icon } from '../ui/icon';
import { Layer, layerIsOpen, MAIN_ID } from '../ui/layer';
import { IconButton } from '../ui/primitives';
import { Toasts } from '../ui/toast';
import { ScreenView } from '../views/index';
import { shellChoices } from './choices';
import { ActionDeskProvider } from './desk';
import { HoldContext, LeaveQuestion, useLeaving, type Leaving } from './leaving';
import { LOOK_SCRIPT, useLook } from './look';
import { NavColumn, whereIs, type Where } from './nav';
import { PageHead } from './page-head';
import { Palette } from './palette';
import { rememberPage } from './recent';
import { ShellContext } from './shell-context';
import { Brand, StepUp, Topbar } from './topbar';
import { useApple } from './use-apple';

/** Where the navigation stands: a full column, a narrow column of icons, or a row on top. */
export type AdminLayout = 'sidebar' | 'rail' | 'top';

export type AdminAppProps = {
  frame: Frame;
  screen: Screen;
  acts: AdminActs;
  layout?: AdminLayout;
  labels?: Partial<AdminLabels>;
  /** The module's own component, for a screen of view `custom`. */
  slot?: ReactNode;
};

const still = () => () => {};

/** The navigation on a small screen. It goes by itself when the screen grows and the column takes its place. */
function NavDrawer({ where, onClose }: { where: Where; onClose(): void }) {
  const { labels } = useAdmin();
  useEffect(() => {
    const wide = window.matchMedia('(min-width: 64rem)');
    wide.addEventListener('change', onClose);
    return () => wide.removeEventListener('change', onClose);
  }, [onClose]);
  return (
    <Layer place="left" label={labels.shellNav} onLeave={onClose}>
      <nav aria-label={labels.shellNav} className="flex h-full flex-col">
        <div className="flex h-12 shrink-0 items-center justify-between border-b pr-2 pl-4">
          <Brand bare />
          <IconButton icon="close" label={labels.shellMenuClose} onClick={onClose} />
        </div>
        <NavColumn where={where} onGo={onClose} />
      </nav>
    </Layer>
  );
}

function AdminShell({ screen, layout, slot, leaving }: { screen: Screen; layout: AdminLayout; slot: ReactNode; leaving: Leaving }) {
  const { frame, labels, address, pending, signOut } = useAdmin();
  const { look, setLook, attach } = useLook();
  // Only what came from the server needs the inline script; React would refuse to run one it draws in the browser.
  const fromServer = useSyncExternalStore(still, () => false, () => true);
  const apple = useApple();
  const [open, setOpen] = useState<'palette' | 'nav' | null>(null);
  const close = useCallback(() => setOpen(null), []);

  const where = whereIs(screen, address.path, frame.nav);
  const nav = layout === 'sidebar' && look.narrow ? 'rail' : layout;
  const choices = useMemo(() => shellChoices(setLook, labels, signOut), [setLook, labels, signOut]);
  const shell = useMemo(() => ({ openPalette: () => setOpen('palette') }), []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== 'k' || !(apple ? event.metaKey : event.ctrlKey) || event.altKey || event.shiftKey) return;
      event.preventDefault();
      if (event.repeat) return;
      // Over an open form or question it stays shut: what was typed there would be lost with the next page.
      setOpen((now) => (now === 'palette' ? null : now === null && !layerIsOpen() ? 'palette' : now));
    };
    // On the way down, because an open layer keeps its keys to itself on the way up.
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [apple]);

  const { title, module, view } = screen;
  useEffect(() => {
    if (view === 'missing' || view === 'failed') return;
    rememberPage(frame.base, frame.user.id, { href: address.path, title, note: module && module.title !== title ? module.title : '', icon: module?.icon ?? 'home' });
  }, [view, title, module, address.path, frame.base, frame.user.id]);

  return (
    <div
      ref={attach}
      data-theme={look.shown}
      data-density={look.density}
      data-nav={nav}
      data-keys={look.keys ? undefined : 'off'}
      // The inline script may have set these before React arrived.
      suppressHydrationWarning
      className="adm group/adm relative min-h-dvh [--adm-row:40px] [--adm-top:48px] data-[density=compact]:[--adm-row:32px]"
    >
      {fromServer ? <script suppressHydrationWarning dangerouslySetInnerHTML={{ __html: LOOK_SCRIPT }} /> : null}
      <a
        href={`#${MAIN_ID}`}
        onClick={(event) => {
          // Without the hash: a host may keep its own address there.
          event.preventDefault();
          document.getElementById(MAIN_ID)?.focus();
        }}
        className="absolute top-2 left-2 z-50 -translate-y-16 rounded-adm bg-adm-raised px-3 py-2 font-medium text-adm-ink focus:translate-y-0 focus:shadow-adm"
      >
        {labels.shellSkip}
      </a>
      <ShellContext value={shell}>
        <ActionDeskProvider screen={screen}>
          <div className="lg:flex">
            {layout === 'top' ? null : (
              <nav aria-label={labels.shellNav} className="sticky top-0 hidden h-[calc(100dvh-var(--adm-bottom,0px))] w-[232px] shrink-0 flex-col border-r bg-adm-alt group-data-[nav=rail]/adm:w-14 lg:flex">
                <div className="flex h-12 shrink-0 items-center border-b px-4 group-data-[nav=rail]/adm:justify-center group-data-[nav=rail]/adm:px-0">
                  <Brand />
                </div>
                <NavColumn where={where} />
                {layout === 'sidebar' ? (
                  <div className="shrink-0 border-t p-2">
                    <button
                      type="button"
                      aria-expanded={!look.narrow}
                      aria-label={look.narrow ? labels.shellExpand : undefined}
                      title={look.narrow ? labels.shellExpand : undefined}
                      onClick={() => setLook({ narrow: !look.narrow })}
                      className="flex h-8 w-full items-center gap-2.5 rounded-adm px-2 text-[13px] leading-none text-adm-muted hover:bg-adm-sunk hover:text-adm-ink group-data-[nav=rail]/adm:justify-center group-data-[nav=rail]/adm:px-0"
                    >
                      <Icon name={look.narrow ? 'arrow-right' : 'arrow-left'} />
                      <span className="group-data-[nav=rail]/adm:hidden">{labels.shellCollapse}</span>
                    </button>
                  </div>
                ) : null}
              </nav>
            )}
            <div className="flex min-h-dvh min-w-0 flex-1 flex-col">
              <Topbar screen={screen} where={where} row={layout === 'top'} look={look} setLook={setLook} onMenu={() => setOpen('nav')} onSearch={() => setOpen('palette')} />
              <main id={MAIN_ID} tabIndex={-1} aria-busy={pending || undefined} className="flex min-w-0 flex-1 flex-col outline-none">
                {/* With the navigation in the bar there is no room for the crumbs; the step back stands over the title. */}
                {layout === 'top' && screen.crumbs.length > 1 ? <div className="-mb-3 hidden px-6 pt-4 lg:flex"><StepUp screen={screen} className="text-adm-muted hover:text-adm-ink" /></div> : null}
                <PageHead screen={screen} />
                <div className="flex min-w-0 flex-1 flex-col">
                  <ScreenView screen={screen} slot={slot} />
                </div>
              </main>
            </div>
          </div>
          {open === 'nav' ? <NavDrawer where={where} onClose={close} /> : null}
          {open === 'palette' ? <Palette choices={choices} onClose={close} /> : null}
          {leaving.asking ? <LeaveQuestion onStay={leaving.stay} onLeave={leaving.leave} /> : null}
          <Toasts />
        </ActionDeskProvider>
      </ShellContext>
    </div>
  );
}

/**
 * The whole admin around one page. A host gives it what to show (`frame`, `screen`) and what to act with (`acts`).
 * For tables and sticky heads it sets `--adm-row` (the height of a row) and `--adm-top` (of the bar above). A page that
 * has a bar of its own at the lower edge sets `--adm-bottom` around it, so nothing of the admin hides behind that bar.
 * `data-keys="off"` on the root says that shortcuts of a single key are not wanted. The host's `Link` must go through
 * `useAdmin().go`, or leaving a form with unsaved changes does not ask.
 */
export function AdminApp({ frame, screen, acts, layout = 'sidebar', labels, slot }: AdminAppProps) {
  const leaving = useLeaving(acts);
  return (
    <AdminProvider frame={frame} acts={leaving.acts} labels={labels}>
      <HoldContext value={leaving.hold}>
        <AdminShell screen={screen} layout={layout} slot={slot} leaving={leaving} />
      </HoldContext>
    </AdminProvider>
  );
}
