import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import type { Person } from '../config';
import { SIGN_IN_PATH } from '../paths';
import { askedPath, signInFor } from '../redirect';
import { COOKIE, readSession } from '../session';
import type { GetConfig } from './sign-in';

/**
 * Who is signed in: the person in ADMIN_USERS whom this request's session cookie names, else null. Null unless the sign-in
 * is set up and the cookie is ours, unexpired, and still names that person with the role and the password hash they signed
 * in under. Ask it for every page and every server function of the admin, on every request; rely on nothing else.
 */
export async function signedIn(getConfig: GetConfig): Promise<Person | null> {
  const config = getConfig();
  if (!config.ok) return null;
  return readSession((await cookies()).get(COOKIE.name)?.value, config.secret, config.users, Date.now());
}

type Route = {
  params: Promise<{ path?: string[] }>;
  searchParams: Promise<Readonly<Record<string, string | string[] | undefined>>>;
};

/**
 * Sends somebody who is not signed in from an admin page to the sign-in page, which brings them back to it. A session
 * cookie that no longer opens anything means the session ended (the browser keeps it a day longer than it lasts): the
 * sign-in page then says so.
 */
export async function sendToSignIn(getConfig: GetConfig, { params, searchParams }: Route): Promise<never> {
  const [{ path = [] }, query] = await Promise.all([params, searchParams]);
  const ended = getConfig().ok && (await cookies()).has(COOKIE.name);
  redirect(signInFor(askedPath(path, query), SIGN_IN_PATH, ended ? 'ended' : undefined));
}
