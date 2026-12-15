// @vitest-environment node
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthConfig } from '../config';
import { hashPassword } from '../password';
import { readSession } from '../session';

// Next stands in: a cookie jar, the request's headers, and redirect() throwing as Next's does.
const next = vi.hoisted(() => {
  class Redirect extends Error {
    constructor(readonly to: string) {
      super(`redirect to ${to}`);
    }
  }
  return { Redirect, jar: new Map<string, { value: string; options: Record<string, unknown> }>(), headers: new Map<string, string>(), connected: 0 };
});
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) => (next.jar.has(name) ? { name, value: next.jar.get(name)?.value } : undefined),
    has: (name: string) => next.jar.has(name),
    set: (name: string, value: string, options: Record<string, unknown>) => void next.jar.set(name, { value, options }),
  }),
  headers: async () => ({ get: (name: string) => next.headers.get(name.toLowerCase()) ?? null }),
}));
vi.mock('next/navigation', () => ({ redirect: (to: string) => { throw new next.Redirect(to); } }));
vi.mock('next/server', () => ({ connection: async () => void (next.connected += 1) }));

const SECRET = 'x'.repeat(32);
const RIGHT = `${'right '.repeat(3)}phrase`;
const WRONG = 'wrong guess';
let open: AuthConfig;
let config: AuthConfig;
const getConfig = () => config;
const closed: AuthConfig = { ok: false, problems: [{ variable: 'ADMIN_USERS', kind: 'missing', detail: 'It is not set.' }] };

beforeAll(async () => {
  open = { ok: true, secret: SECRET, users: new Map([['mara@example.com', { email: 'mara@example.com', role: 'owner', hash: await hashPassword(RIGHT) }]]) };
});

// Each test loads the module anew with no throttle in the process, as a fresh server would.
async function fresh() {
  delete (globalThis as { __adminSignInThrottle?: unknown }).__adminSignInThrottle;
  vi.resetModules();
  return import('./sign-in');
}
const form = (fields: Record<string, string>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
};
/** The address the action redirected to, or the answer it gave. */
async function outcome<T>(run: Promise<T>): Promise<{ to: string } | { answer: T }> {
  try {
    return { answer: await run };
  } catch (error) {
    if (error instanceof next.Redirect) return { to: error.to };
    throw error;
  }
}

beforeEach(() => {
  next.jar.clear();
  next.headers.clear();
  next.headers.set('x-forwarded-for', '203.0.113.7');
  config = open;
});
afterEach(() => vi.unstubAllEnvs());

// Each sign-in runs the real password check (scrypt at full cost): on a busy machine that takes longer than five seconds.
describe('signIn', { timeout: 30_000 }, () => {
  it('sets the session cookie for the right password and goes to the page that was asked for', async () => {
    const { signInActions } = await fresh();
    const done = await outcome(signInActions(getConfig).signIn(null, form({ email: ' Mara@Example.com ', password: RIGHT, next: '/admin/orders?tab=open' })));
    expect(done).toEqual({ to: '/admin/orders?tab=open' });
    const cookie = next.jar.get('admin_session');
    expect(cookie?.options).toEqual({ httpOnly: true, sameSite: 'strict', path: '/admin', maxAge: 43_200 + 86_400, secure: false });
    if (config.ok) expect(readSession(cookie?.value, SECRET, config.users, Date.now())?.email).toBe('mara@example.com');
  });

  it('marks the cookie Secure in production', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    const { signInActions } = await fresh();
    await outcome(signInActions(getConfig).signIn(null, form({ email: 'mara@example.com', password: RIGHT })));
    expect(next.jar.get('admin_session')?.options.secure).toBe(true);
  });

  it.each([
    ['another site', '//elsewhere.example/admin'],
    ['a full address', 'https://elsewhere.example/admin'],
    ['a page outside the admin', '/sign-in'],
    ['nothing', undefined],
  ])('goes to the front page of the admin, never to %s', async (_what, asked) => {
    const { signInActions } = await fresh();
    const done = await outcome(signInActions(getConfig).signIn(null, form({ email: 'mara@example.com', password: RIGHT, ...(asked === undefined ? {} : { next: asked }) })));
    expect(done).toEqual({ to: '/admin' });
  });

  it('answers a wrong password and an unknown email alike, keeps the email, never the password, and sets no cookie', async () => {
    const { signInActions } = await fresh();
    const door = signInActions(getConfig);
    expect(await outcome(door.signIn(null, form({ email: 'mara@example.com', password: WRONG })))).toEqual({ answer: { status: 'failed', email: 'mara@example.com' } });
    expect(await outcome(door.signIn(null, form({ email: 'nobody@example.com', password: RIGHT })))).toEqual({ answer: { status: 'failed', email: 'nobody@example.com' } });
    expect(next.jar.size).toBe(0);
  });

  it('refuses the sixth wrong try from one address, names the longest wait, and keeps the count across a reload', async () => {
    const first = await fresh();
    const door = first.signInActions(getConfig);
    for (let i = 0; i < 5; i += 1) expect((await door.signIn(null, form({ email: 'mara@example.com', password: `wrong ${i}` }))).status).toBe('failed');
    // A development reload evaluates the module again: the throttle of the process is the same one.
    vi.resetModules();
    const again = (await import('./sign-in')).signInActions(getConfig);
    expect(await outcome(again.signIn(null, form({ email: 'mara@example.com', password: RIGHT })))).toEqual({ answer: { status: 'throttled', email: 'mara@example.com', minutes: 15 } });
    expect(next.jar.size).toBe(0);
    // Another address still gets in with the right password: a stranger cannot lock a colleague out.
    next.headers.set('x-forwarded-for', '192.0.2.44');
    expect(await outcome(again.signIn(null, form({ email: 'mara@example.com', password: RIGHT })))).toEqual({ to: '/admin' });
  });

  it('stays closed while it is not set up', async () => {
    config = closed;
    const { signInActions } = await fresh();
    expect(await outcome(signInActions(getConfig).signIn(null, form({ email: 'mara@example.com', password: RIGHT })))).toEqual({ answer: { status: 'not-set-up' } });
    expect(next.jar.size).toBe(0);
  });

  it('reads only text fields', async () => {
    const { signInActions } = await fresh();
    const data = new FormData();
    data.set('email', new Blob(['mara@example.com']));
    data.set('password', new Blob([RIGHT]));
    expect(await outcome(signInActions(getConfig).signIn(null, data))).toEqual({ answer: { status: 'failed', email: '' } });
  });
});

describe('signOut', () => {
  it('ends the session in this browser with the same flags and goes to the sign-in page that says so', async () => {
    const { signInActions } = await fresh();
    next.jar.set('admin_session', { value: 'anything', options: {} });
    expect(await outcome(signInActions(getConfig).signOut())).toEqual({ to: '/sign-in?reason=signed-out' });
    expect(next.jar.get('admin_session')).toEqual({ value: '', options: { httpOnly: true, sameSite: 'strict', path: '/admin', maxAge: 0, secure: false } });
  });
});

describe('signInPage', () => {
  const query = (values: Record<string, string | string[]>) => Promise.resolve(values);

  it('is read for each request, never at build time', async () => {
    const { signInPage } = await fresh();
    const before = next.connected;
    await signInPage(getConfig, query({}));
    expect(next.connected).toBe(before + 1);
  });

  it('keeps a page of the admin to go back to, and says why you are here', async () => {
    const { signInPage } = await fresh();
    expect(await signInPage(getConfig, query({ next: '/admin/orders' }))).toEqual({ next: '/admin/orders', state: { status: 'asked' } });
    expect(await signInPage(getConfig, query({ next: ['/admin/team', '/admin/orders'], reason: 'ended' }))).toEqual({ next: '/admin/team', state: { status: 'ended' } });
    expect(await signInPage(getConfig, query({ next: '//elsewhere.example', reason: 'signed-out' }))).toEqual({ next: '/admin', state: { status: 'signed-out' } });
    expect(await signInPage(getConfig, query({ reason: 'anything else' }))).toEqual({ next: '/admin', state: { status: 'idle' } });
  });

  it('lists what is missing in development, and says nothing about it in production', async () => {
    config = closed;
    const { signInPage } = await fresh();
    vi.stubEnv('NODE_ENV', 'development');
    const shown = await signInPage(getConfig, query({}));
    expect(shown.state.status === 'not-set-up' && shown.state.help?.map((item) => item.variable)).toEqual(['ADMIN_USERS']);
    vi.stubEnv('NODE_ENV', 'production');
    expect((await signInPage(getConfig, query({}))).state).toEqual({ status: 'not-set-up' });
  });
});
