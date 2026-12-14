'use client';

import { signOut } from '@/app/sign-in/actions';
import { NextAdmin, type NextAdminClientProps } from '@/components/admin/kit/hosts/next/client';
import { run, search } from './actions';

// The admin in the browser. layout is "sidebar", "rail" or "top"; signOut adds the sign-out to the user's menu.
export function AdminClient(props: NextAdminClientProps) {
  return <NextAdmin {...props} run={run} search={search} layout="sidebar" signOut={() => void signOut()} />;
}
