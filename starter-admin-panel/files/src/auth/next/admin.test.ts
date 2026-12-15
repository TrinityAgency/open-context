// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthConfig, Person } from '../config';
import { sessionCookie } from '../session';

// Next stands in: a cookie jar, and redirect() throwing as Next's does.
const next = vi.hoisted(() => {
  class Redirect extends Error {
    constructor(readonly to: string) {
      super(`redirect to ${to}`);
    }
  }
  return { Redirect, jar: new Map<string, string>() };
});
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) => (next.jar.has(name) ? { name, value: next.jar.get(name) } : undefined),
    has: (name: string) => next.jar.has(name),
  }),
}));
vi.mock('next/navigation', () => ({ redirect: (to: string) => { throw new next.Redirect(to); } }));

const { sendToSignIn, signedIn } = await import('./admin');

const SECRET = 'x'.repeat(32);
const mara: Person = { email: 'mara@example.com', role: 'owner', hash: 'scrypt:one' };
const open = (...people: Person[]): AuthConfig => ({ ok: true, secret: SECRET, users: new Map(people.map((person) => [person.email, person])) });
const closed: AuthConfig = { ok: false, problems: [] };
let config: AuthConfig = open(mara);
const getConfig = () => config;

beforeEach(() => {
  next.jar.clear();
  config = open(mara);
});

describe('signedIn', () => {
  it('names the person of a session cookie made for them', async () => {
    next.jar.set('admin_session', sessionCookie(mara, SECRET, Date.now()));
    expect(await signedIn(getConfig)).toEqual(mara);
  });

  it('is nobody without a cookie, with a forged one, or while the sign-in is not set up', async () => {
    expect(await signedIn(getConfig)).toBeNull();
    next.jar.set('admin_session', sessionCookie(mara, `${SECRET}!`, Date.now()));
    expect(await signedIn(getConfig)).toBeNull();
    next.jar.set('admin_session', sessionCookie(mara, SECRET, Date.now()));
    config = closed;
    expect(await signedIn(getConfig)).toBeNull();
  });

  it('is nobody once the person left ADMIN_USERS or their role or password changed', async () => {
    next.jar.set('admin_session', sessionCookie(mara, SECRET, Date.now()));
    for (const now of [open(), open({ ...mara, role: 'viewer' }), open({ ...mara, hash: 'scrypt:two' })]) {
      config = now;
      expect(await signedIn(getConfig)).toBeNull();
    }
  });
});

describe('sendToSignIn', () => {
  const route = (path: string[] | undefined, query: Record<string, string | string[]>) => ({ params: Promise.resolve(path ? { path } : {}), searchParams: Promise.resolve(query) });
  const goes = (run: Promise<unknown>) => run.then(() => null, (error: unknown) => (error instanceof next.Redirect ? error.to : Promise.reject(error)));

  it('sends to the sign-in page with the page that was asked for', async () => {
    expect(await goes(sendToSignIn(getConfig, route(['orders', 'ord 1'], { tab: 'open' })))).toBe('/sign-in?next=%2Fadmin%2Forders%2Ford%25201%3Ftab%3Dopen');
    expect(await goes(sendToSignIn(getConfig, route(undefined, {})))).toBe('/sign-in?next=%2Fadmin');
  });

  it('says that the session ended when the browser still holds a cookie that opens nothing', async () => {
    next.jar.set('admin_session', 'expired or forged');
    expect(await goes(sendToSignIn(getConfig, route(['team'], {})))).toBe('/sign-in?next=%2Fadmin%2Fteam&reason=ended');
  });

  it('names no ended session while the sign-in is not set up', async () => {
    next.jar.set('admin_session', 'anything');
    config = closed;
    expect(await goes(sendToSignIn(getConfig, route(['team'], {})))).toBe('/sign-in?next=%2Fadmin%2Fteam');
  });
});
