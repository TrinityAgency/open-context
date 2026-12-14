import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getConfig } from '@/auth/env';
import { SIGN_IN_PATH } from '@/auth/paths';
import { askedPath, signInFor } from '@/auth/redirect';
import { COOKIE } from '@/auth/session';
import { NextAdminPage, type AdminRouteProps } from '@/components/admin/kit/hosts/next/page';
import { admin } from '@/components/admin/modules';
import { AdminClient } from '../admin-client';
import { getUser } from '../user';

export const metadata: Metadata = { title: 'Admin', robots: { index: false, follow: false } };

// Every page of the admin: the address decides which one. Nobody signed in: to the sign-in page, which sends them back here.
export default async function Page({ params, searchParams }: AdminRouteProps) {
  const user = await getUser();
  if (!user) {
    const [{ path = [] }, query] = await Promise.all([params, searchParams]);
    const asked = askedPath(path, query);
    // A session cookie that no longer opens anything means the session ended (it stays in the browser a day longer than it lasts).
    const ended = getConfig().ok && (await cookies()).has(COOKIE.name);
    redirect(signInFor(asked, SIGN_IN_PATH, ended ? 'ended' : undefined));
  }
  return <NextAdminPage admin={admin} user={user} params={params} searchParams={searchParams} client={AdminClient} />;
}
