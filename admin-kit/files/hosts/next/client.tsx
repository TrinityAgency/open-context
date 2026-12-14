'use client';

import type { Route } from 'next';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useTransition, type ReactNode } from 'react';

import { parseHref, patchQuery, toHref } from '../../conductor/address';
import type { Address, AdminActs, Frame, LinkProps, Screen } from '../../frame';
import { ADMIN_LABELS, type AdminLabels } from '../../labels';
import { AdminApp, type AdminLayout } from '../../shell/admin-app';
import { useAdmin } from '../../ui/context';

/** What the server page hands to the project's client component, which passes it on to <NextAdmin>. */
export type NextAdminClientProps = { address: Address; frame: Frame; screen: Screen; labels?: Partial<AdminLabels>; slot?: ReactNode };

export type NextAdminProps = NextAdminClientProps & {
  /** The project's two server functions (app/admin/actions.ts). */
  run: AdminActs['run'];
  search: AdminActs['search'];
  layout?: AdminLayout;
  signOut?: () => void;
};

/** Through the host's `go`, so a click shows as pending too. Not fetched ahead: a list would load every record it links. */
function AdminLink({ href, onClick, ...props }: LinkProps) {
  const { go } = useAdmin();
  return (
    <Link
      {...props}
      href={href as Route}
      prefetch={false}
      onClick={onClick && (() => onClick())}
      onNavigate={(event) => {
        event.preventDefault();
        go(href);
      }}
    />
  );
}

export function NextAdmin({ address, frame, screen, labels, slot, run, search, layout, signOut }: NextAdminProps) {
  const router = useRouter();
  const [pending, startLoading] = useTransition();

  // The address asked for last. Two quick changes build on each other, not both on the page still on display.
  const wanted = useRef(address);
  useEffect(() => {
    if (!pending) wanted.current = address;
  }, [address, pending]);

  const acts = useMemo<AdminActs>(() => ({
    address,
    pending,
    Link: AdminLink,
    go(href) {
      wanted.current = parseHref(href);
      startLoading(() => router.push(href as Route));
    },
    setQuery(patch) {
      const { path, query } = wanted.current;
      // Typed on a page that is already on its way out.
      if (path !== address.path) return;
      wanted.current = { path, query: patchQuery(query, patch) };
      const href = toHref(wanted.current) as Route;
      startLoading(() => ('q' in patch ? router.replace(href, { scroll: false }) : router.push(href, { scroll: false })));
    },
    async run(call) {
      try {
        const result = await run(call);
        if (result.ok) {
          const { href } = result;
          if (href !== undefined) wanted.current = parseHref(href);
          startLoading(() => {
            if (href !== undefined) router.push(href as Route);
            // Also throws away the pages Next kept for "back", which show things as they were.
            router.refresh();
          });
        }
        return result;
      } catch {
        // The call never arrived or its answer never came back: offline, or a new version was deployed meanwhile.
        return { ok: false, message: labels?.outcomeUnknown ?? ADMIN_LABELS.outcomeUnknown };
      }
    },
    search,
    signOut,
  }), [address, pending, labels, router, run, search, signOut]);

  return <AdminApp frame={frame} screen={screen} acts={acts} layout={layout} labels={labels} slot={slot} />;
}
