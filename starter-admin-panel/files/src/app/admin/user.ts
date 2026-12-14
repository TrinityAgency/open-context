import { cookies } from 'next/headers';
import type { AdminUser } from '@/components/admin/kit/admin-types';
import { getConfig } from '@/auth/env';
import { nameOf } from '@/auth/people';
import { COOKIE, readSession } from '@/auth/session';

/**
 * Who is asking? The one place that decides. The admin's page and its two server functions call it on every request;
 * nothing else (no proxy, no layout, not the sign-in page, which only checks a password) is relied on. Null unless the
 * sign-in is set up and the cookie is ours, unexpired, and still names a person in ADMIN_USERS with the role and password
 * they signed in under. The role comes from that list, never from the cookie alone, an address or a form.
 *
 * To read people from a table of your own: look the person up here, by the id the cookie names, and take the role and the
 * state (active or not) from the row; return null for anyone who is not active. See "Your own people" in the README.
 */
export async function getUser(): Promise<AdminUser | null> {
  const config = getConfig();
  if (!config.ok) return null;
  const person = readSession((await cookies()).get(COOKIE.name)?.value, config.secret, config.users, Date.now());
  return person ? { id: person.email, name: nameOf(person.email), email: person.email, role: person.role } : null;
}
