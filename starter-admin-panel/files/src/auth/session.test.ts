// @vitest-environment node
import { describe, expect, it } from 'vitest';
import type { Person } from './config';
import { COOKIE, COOKIE_EXTRA_SECONDS, cookieOptions, readSession, SESSION_SECONDS, sessionCookie } from './session';

const SECRET = 'a-secret-with-at-least-32-characters!';
const mara: Person = { email: 'mara@example.com', role: 'owner', hash: 'scrypt:one' };
const users = (...people: Person[]) => new Map(people.map((person) => [person.email, person]));
const NOW = 1_800_000_000_000;

describe('the session cookie', () => {
  it('names the person it was made for', () => {
    const value = sessionCookie(mara, SECRET, NOW);
    expect(readSession(value, SECRET, users(mara), NOW + 1000)).toEqual(mara);
  });

  it('ends at its expiry', () => {
    const value = sessionCookie(mara, SECRET, NOW);
    expect(readSession(value, SECRET, users(mara), NOW + SESSION_SECONDS * 1000 - 1)).not.toBeNull();
    expect(readSession(value, SECRET, users(mara), NOW + SESSION_SECONDS * 1000)).toBeNull();
  });

  it('stays in the browser longer than it lasts, so the end of a session can be named, and opens nothing in that time', () => {
    expect(COOKIE.maxAge).toBe(SESSION_SECONDS + COOKIE_EXTRA_SECONDS);
    expect(COOKIE_EXTRA_SECONDS).toBe(86_400);
    const value = sessionCookie(mara, SECRET, NOW);
    for (const later of [SESSION_SECONDS * 1000, SESSION_SECONDS * 1000 + 1, (SESSION_SECONDS + COOKIE_EXTRA_SECONDS) * 1000 - 1]) {
      expect(readSession(value, SECRET, users(mara), NOW + later), `${later} ms on`).toBeNull();
    }
  });

  it('ends when the role, the password hash or the person changes, or the secret does', () => {
    const value = sessionCookie(mara, SECRET, NOW);
    expect(readSession(value, SECRET, users({ ...mara, role: 'viewer' }), NOW)).toBeNull();
    expect(readSession(value, SECRET, users({ ...mara, hash: 'scrypt:two' }), NOW)).toBeNull();
    expect(readSession(value, SECRET, users(), NOW)).toBeNull();
    expect(readSession(value, `${SECRET}!`, users(mara), NOW)).toBeNull();
  });

  it('refuses a cookie that was changed, and anything that is not one', () => {
    const [payload = '', mac = ''] = sessionCookie(mara, SECRET, NOW).split('.');
    const forged = Buffer.from(JSON.stringify({ e: mara.email, r: 'owner', x: NOW * 2, h: 'x' })).toString('base64url');
    for (const bad of [`${forged}.${mac}`, `${payload}.${mac.slice(0, -2)}AA`, payload, `${payload}.${mac}.${mac}`, '', '.', 'a.b', undefined]) {
      expect(readSession(bad, SECRET, users(mara), NOW)).toBeNull();
    }
  });

  it('does not take the role from the cookie alone', () => {
    const asViewer = { ...mara, role: 'viewer' };
    const value = sessionCookie(asViewer, SECRET, NOW);
    expect(readSession(value, SECRET, users(asViewer), NOW)?.role).toBe('viewer');
    expect(readSession(value, SECRET, users(mara), NOW)).toBeNull();
  });

  it('is set for the admin only, out of reach of script and other sites', () => {
    expect(cookieOptions(true)).toEqual({ httpOnly: true, sameSite: 'strict', path: '/admin', maxAge: COOKIE.maxAge, secure: true });
    expect(cookieOptions(false).secure).toBe(false);
  });
});
