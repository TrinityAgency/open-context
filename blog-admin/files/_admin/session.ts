// The session cookie: `<payload>.<mac>` in base64url, the payload `{ e, x, h }` (the editor's email, the expiry in
// milliseconds, and a tie to the password hash the editor signed in under), the mac HMAC-SHA256 over the payload part
// with BLOG_ADMIN_SECRET. Nothing is stored on the server: a session ends at its expiry, when the secret changes, when
// its email leaves BLOG_ADMIN_USERS, or when that editor's password hash changes.
import { createHmac, timingSafeEqual } from 'node:crypto';
import { ADMIN } from '../content';
import { normalizeEmail } from './config';

// Sent only to the dashboard's own path (content.ts's ADMIN.base), so a dashboard served elsewhere keeps its sign-in.
export const COOKIE = { name: 'oc_blog_admin', path: ADMIN.base, maxAge: 43200 } as const;

/** How the cookie is set (R59): never readable by script, never sent from another site, and `Secure` when asked. */
export function cookieOptions(secure: boolean) {
  return { httpOnly: true, sameSite: 'strict' as const, path: COOKIE.path, maxAge: COOKIE.maxAge, secure };
}

const PART = /^[A-Za-z0-9_-]+$/;

function mac(payload: string, secret: string): Buffer {
  return createHmac('sha256', secret).update(payload).digest();
}

// 128 bits of an HMAC of the hash: the hash itself never leaves the server.
function tie(hash: string, secret: string): string {
  return createHmac('sha256', secret).update(`password:${hash}`).digest('base64url').slice(0, 22);
}

// The cookie's value for an editor signing in at `now` (milliseconds) with the password hash `hash`.
export function sessionCookie(email: string, secret: string, now: number, hash: string): string {
  const body = { e: normalizeEmail(email), x: now + COOKIE.maxAge * 1000, h: tie(hash, secret) };
  const payload = Buffer.from(JSON.stringify(body), 'utf8').toString('base64url');
  return `${payload}.${mac(payload, secret).toString('base64url')}`;
}

// The editor's email for a cookie that is well formed, signed with this secret, not expired at `now`, and names an
// editor still in `users` with the password hash it was signed under; null for anything else.
export function readSession(value: string | undefined, secret: string, users: Map<string, string>, now: number): string | null {
  if (typeof value !== 'string') return null;
  const parts = value.split('.');
  if (parts.length !== 2) return null;
  const [payload, sent] = parts as [string, string];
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
  const { e, x, h } = data as { e?: unknown; x?: unknown; h?: unknown };
  if (typeof e !== 'string' || typeof x !== 'number' || !Number.isFinite(x) || x <= now) return null;
  const hash = users.get(e);
  return hash !== undefined && h === tie(hash, secret) ? e : null;
}

/**
 * A new cookie for a session past half its life (the same editor, twelve hours from `now`), so an editor who keeps
 * saving is not signed out mid-edit; null while more than half is left, and for any cookie readSession refuses.
 */
export function renewal(value: string | undefined, secret: string, users: Map<string, string>, now: number): string | null {
  const email = readSession(value, secret, users, now);
  if (email === null || value === undefined) return null;
  const { x } = JSON.parse(Buffer.from(value.split('.')[0]!, 'base64url').toString('utf8')) as { x: number };
  if (x - now > (COOKIE.maxAge * 1000) / 2) return null;
  return sessionCookie(email, secret, now, users.get(email)!);
}
