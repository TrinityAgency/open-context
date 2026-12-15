import type { Metadata } from 'next';
import { getConfig } from '@/access/env';
import { sendToSignIn } from '@/auth/next/admin';
import { NextAdminPage, type AdminRouteProps } from '@/components/admin/kit/hosts/next/page';
import { admin } from '@/components/admin/modules';
import { AdminClient } from '../admin-client';
import { getUser } from '../user';

export const metadata: Metadata = { title: 'Admin', robots: { index: false, follow: false } };

// Every page of the admin: the address decides which one. Nobody signed in: to the sign-in page, which sends them back here.
export default async function Page({ params, searchParams }: AdminRouteProps) {
  const user = await getUser();
  if (!user) return sendToSignIn(getConfig, { params, searchParams });
  return <NextAdminPage admin={admin} user={user} params={params} searchParams={searchParams} client={AdminClient} />;
}
