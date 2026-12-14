import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { createElement, type ComponentType } from 'react';

import type { AdminUser } from '../../admin-types';
import { queryOf } from '../../conductor/address';
import type { Conductor } from '../../conductor/conduct';
import type { NextAdminClientProps } from './client';

/** What Next gives the page at app/admin/[[...path]]/page.tsx. */
export type AdminRouteProps = {
  params: Promise<{ path?: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export type NextAdminPageProps = AdminRouteProps & {
  admin: Conductor;
  /** Whoever is signed in, asked on the server for this very request. Null: there is no admin here. */
  user: AdminUser | null;
  /** Your client component around <NextAdmin>, which holds the two server functions. */
  client: ComponentType<NextAdminClientProps>;
};

let told = false;

/** Resolves the address for this user and draws it. What is missing, or not theirs to see, is Next's own "not found" page. */
export async function NextAdminPage({ admin, user, params, searchParams, client }: NextAdminPageProps) {
  await connection(); // never from a cache: every answer is for one user
  if (!user) {
    if (!told) console.warn(`[admin] Nobody is signed in, so ${admin.base || '/'} answers "not found". Connect your sign-in in getUser() (app/admin/user.ts).`);
    told = true;
    notFound();
  }
  const [{ path = [] }, search] = await Promise.all([params, searchParams]);
  const address = { path: [admin.base, ...path].join('/') || '/', query: queryOf(search) };
  const now = new Date().toISOString();
  const [frame, screen] = await Promise.all([admin.frame(user, now), admin.screen(user, address, now)]);
  if (screen.view === 'missing') notFound();

  const custom = screen.view === 'custom' ? admin.component(screen.slot) : null;
  const slot = custom && screen.view === 'custom' ? createElement(custom, { data: screen.data }) : undefined;
  return createElement(client, { address, frame, screen, labels: admin.labels, slot });
}
