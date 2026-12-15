// The session cookie: `<payload>.<mac>` in base64url, the payload `{ e, r, x, h }` (the email, the role, the expiry in
// milliseconds, and a tie to the password hash and the role the person signed in under), the mac HMAC-SHA256 over the
// payload part with ADMIN_SESSION_SECRET. Nothing is stored on the server: a session ends at its expiry, when the
// secret changes, when the person leaves ADMIN_USERS, and when their role or their password hash changes.
import { createHmac, timingSafeEqual } from 'node:crypto';
import { normalizeEmail, type Person } from './config';
import { ADMIN_PATH } from './paths';

/** How long a session lasts: the expiry inside the cookie, which alone decides whether it opens anything. */
export const SESSION_SECONDS = 43_200;
/** How much longer than that the browser keeps the cookie, so the sign-in page can say that the session ended (an expired cookie opens nothing). */
export const COOKIE_EXTRA_SECONDS = 86_400;

// Sent only to the admin's own path, so nothing outside the admin ever carries it.
export const COOKIE = { name: 'admin_session', path: ADMIN_PATH, maxAge: SESSION_SECONDS + COOKIE_EXTRA_SECONDS } as const;

/** How the cookie is set: never readable by script, never sent from another site, and `Secure` when asked. */
export function cookieOptions(secure: boolean) {
  return { httpOnly: true, sameSite: 'strict' as const, path: COOKIE.path, maxAge: COOKIE.maxAge, secure };
}

const PART = /^[A-Za-z0-9_-]+$/;

function mac(payload: string, secret: string): Buffer {
  return createHmac('sha256', secret).update(payload).digest();
}

// 128 bits of an HMAC of the hash and the role: the hash itself never leaves the server.
function tie(person: Pick<Person, 'hash' | 'role'>, secret: string): string {
  return createHmac('sha256', secret).update(`person:${person.role}:${person.hash}`).digest('base64url').slice(0, 22);
}

/** The cookie's value for a person signing in at `now` (milliseconds). */
export function sessionCookie(person: Person, secret: string, now: number): string {
  const body = { e: normalizeEmail(person.email), r: person.role, x: now + SESSION_SECONDS * 1000, h: tie(person, secret) };
  const payload = Buffer.from(JSON.stringify(body), 'utf8').toString('base64url');
  return `${payload}.${mac(payload, secret).toString('base64url')}`;
}

/**
 * The person for a cookie that is well formed, signed with this secret, not expired at `now`, and names someone still in
 * `users` with the role and the password hash it was signed under; null for anything else.
 */
export function readSession(value: string | undefined, secret: string, users: ReadonlyMap<string, Person>, now: number): Person | null {
  if (typeof value !== 'string') return null;
  const parts = value.split('.');
  if (parts.length !== 2) return null;
  const [payload = '', sent = ''] = parts;
  if (!PART.test(payload) || !PART.test(sent)) return null;
  const given = Buffer.from(sent, 'base64url');
  const expected = mac(payload, secret);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  let data: unknown;
  try {
    data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
  } catch {
    return null;
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
  const { e, r, x, h } = data as { e?: unknown; r?: unknown; x?: unknown; h?: unknown };
  if (typeof e !== 'string' || typeof r !== 'string' || typeof x !== 'number' || !Number.isFinite(x) || x <= now) return null;
  const person = users.get(e);
  return person !== undefined && person.role === r && h === tie(person, secret) ? person : null;
}
