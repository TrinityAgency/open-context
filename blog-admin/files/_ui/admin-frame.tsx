import type { ComponentProps, ReactNode } from 'react';
import type { AdminLabels } from '../labels';
import type { LinkComponent } from '../site-types';
import { SignOutButton, type SignOutAction } from './sign-out-button';
import { FOCUS, LIST, PAGE } from './styles';

export type AdminFrameProps = {
  /** The site's name, at the start of the header. */
  siteName: string;
  /** Where the dashboard is served (content.ts's ADMIN.base). */
  base: string;
  /** The page the editor is on, marked in the navigation. */
  current?: 'posts' | 'people';
  /** The sign-out action. Without it (signed out) the header shows the site's name only. */
  signOut?: SignOutAction;
  labels: AdminLabels;
  /** Renders the navigation's links; pass next/link's Link in a Next app. Default: a plain `a`. */
  LinkComponent?: LinkComponent;
  /** The page: its own `main` with one `h1`. */
  children: ReactNode;
};

function PlainLink(props: ComponentProps<LinkComponent>) {
  return <a {...props} />;
}

const NAV_LINK = `m-0 rounded-[var(--oc-radius,0.25rem)] text-sm text-[var(--oc-ink,oklch(20.5%_0_none))] underline-offset-4 hover:underline aria-[current=page]:font-semibold aria-[current=page]:underline ${FOCUS}`;
// Visually hidden until focused (nothing but the 1 px box sr-only gives it), then drawn over the header's corner.
const SKIP = `sr-only focus:top-2 focus:left-4 focus:z-50 focus:m-0 focus:h-auto focus:w-auto focus:overflow-visible focus:rounded-[calc(var(--oc-radius,0.25rem)*1.5)] focus:bg-[var(--oc-surface,#fff)] focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:whitespace-nowrap focus:text-[var(--oc-ink,oklch(20.5%_0_none))] focus:[clip-path:none] ${FOCUS}`;

/** The dashboard's page: a skip link, the header (the site's name, the navigation, sign-out) and the page. */
export function AdminFrame({ siteName, base, current, signOut, labels, LinkComponent: L = PlainLink, children }: AdminFrameProps) {
  return (
    <div className={`relative ${PAGE}`}>
      <a href="#main" className={SKIP}>
        {labels.skip}
      </a>
      <header className="m-0 box-border border-b border-[var(--oc-line,oklch(92.2%_0_none))] bg-[var(--oc-surface-alt,oklch(98.5%_0_none))]">
        <div className="m-0 mx-auto box-border flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
          <p className="m-0 min-w-0 text-base font-semibold text-[var(--oc-ink,oklch(20.5%_0_none))] wrap-anywhere">
            {siteName}
            <span className="font-normal"> · {labels.dashboard}</span>
          </p>
          {signOut ? (
            <div className="m-0 flex min-w-0 grow flex-wrap items-center justify-between gap-x-6 gap-y-2">
              <nav aria-label={labels.navigation} className="m-0 min-w-0">
                <ul className={`${LIST} flex flex-wrap gap-x-4 gap-y-1`}>
                  <li className="m-0">
                    <L href={base} aria-current={current === 'posts' ? 'page' : undefined} className={NAV_LINK}>
                      {labels.posts}
                    </L>
                  </li>
                  <li className="m-0">
                    <L href={`${base}/people`} aria-current={current === 'people' ? 'page' : undefined} className={NAV_LINK}>
                      {labels.people}
                    </L>
                  </li>
                </ul>
              </nav>
              <SignOutButton signOut={signOut} signInHref={`${base}/sign-in`} labels={labels} />
            </div>
          ) : null}
        </div>
      </header>
      {children}
    </div>
  );
}
