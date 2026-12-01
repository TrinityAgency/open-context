// The signed-in editor of the request being served, or null. Every server action and every page of the dashboard
// asks this first, before it reads any input: a page's check never stands in for an action's.
import { cookies, headers } from 'next/headers';
import { readConfig, secureCookies } from './config';
import { COOKIE, cookieOptions, readSession, renewal } from './session';

export async function currentEditor(): Promise<string | null> {
  const value = (await cookies()).get(COOKIE.name)?.value;
  const config = readConfig();
  if (!config.ok) return null;
  return readSession(value, config.secret, config.users, Date.now());
}

/**
 * Re-issues the session cookie once half its life has passed (an action may set cookies; a page may not). Every
 * action calls it after currentEditor, so an editor who keeps saving stays signed in.
 */
export async function renewSession(): Promise<void> {
  const jar = await cookies();
  const config = readConfig();
  if (!config.ok) return;
  const value = renewal(jar.get(COOKIE.name)?.value, config.secret, config.users, Date.now());
  if (value !== null) jar.set(COOKIE.name, value, cookieOptions(secureCookies()));
}

/**
 * The address the sign-in throttle counts: the last X-Forwarded-For entry (the one the nearest proxy wrote), else
 * X-Real-IP, else null when the server cannot tell. Without a proxy that sets the header a client can forge it, which
 * escapes only the address count, never the email's. At most 64 characters.
 */
export async function requestAddress(): Promise<string | null> {
  const given = await headers();
  const forwarded = (given.get('x-forwarded-for') ?? '')
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean)
    .at(-1);
  const address = forwarded ?? given.get('x-real-ip')?.trim();
  return address ? address.slice(0, 64) : null;
}
