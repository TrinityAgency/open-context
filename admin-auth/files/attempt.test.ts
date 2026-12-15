// @vitest-environment node
import { describe, expect, it } from 'vitest';
import type { AuthConfig } from './config';
import { attemptSignIn } from './attempt';
import { createSignInThrottle } from './throttle';
import { hashPassword, TooBusy, verifyPassword } from './password';

const NOW = 1_800_000_000_000;

/** A configuration with one person whose password is "right", and a verifier that counts every check it is asked to run. */
async function world() {
  const hash = await hashPassword('right');
  const config: AuthConfig = { ok: true, secret: 'x'.repeat(32), users: new Map([['mara@example.com', { email: 'mara@example.com', role: 'owner', hash }]]) };
  const checks = { started: 0 };
  // Slow, like scrypt: every check yields, so parallel attempts overlap the way they do on a server.
  const verify = async (password: string, stored: string | undefined) => {
    checks.started += 1;
    await new Promise((resolve) => setTimeout(resolve, 5));
    return password === 'right' && stored === hash;
  };
  return { config, checks, verify, throttle: createSignInThrottle() };
}

const guess = (w: Awaited<ReturnType<typeof world>>, email: string, address: string | null, password = 'wrong') =>
  attemptSignIn({ config: w.config, throttle: w.throttle, verify: w.verify, email, password, address, now: NOW });

describe('the sign-in sequence under parallel guesses', () => {
  it('checks at most five guesses for one email from one address, however many arrive together', async () => {
    const w = await world();
    const answers = await Promise.all(Array.from({ length: 66 }, () => guess(w, 'mara@example.com', '203.0.113.7')));
    expect(w.checks.started).toBe(5);
    expect(answers.filter((a) => a.status === 'failed')).toHaveLength(5);
    expect(answers.filter((a) => a.status === 'throttled')).toHaveLength(61);
  });

  it('checks at most thirty guesses for one email, from any number of addresses', async () => {
    const w = await world();
    const answers = await Promise.all(Array.from({ length: 66 }, (_, i) => guess(w, 'mara@example.com', `198.51.100.${i}`)));
    expect(w.checks.started).toBe(30);
    expect(answers.filter((a) => a.status === 'throttled')).toHaveLength(36);
  });

  it('checks at most twenty guesses from one address, however many emails it tries (spraying)', async () => {
    const w = await world();
    const answers = await Promise.all(Array.from({ length: 66 }, (_, i) => guess(w, `person${i}@example.com`, '203.0.113.9')));
    expect(w.checks.started).toBe(20);
    expect(answers.filter((a) => a.status === 'throttled')).toHaveLength(46);
  });

  it('holds the same limits with the real password check', { timeout: 30_000 }, async () => {
    const w = await world();
    let started = 0;
    const real = async (password: string, hash: string | undefined) => (started += 1, verifyPassword(password, hash));
    const answers = await Promise.all(Array.from({ length: 12 }, () => attemptSignIn({ config: w.config, throttle: w.throttle, verify: real, email: 'mara@example.com', password: 'wrong', address: '203.0.113.7', now: NOW })));
    expect(started).toBe(5);
    expect(answers.filter((a) => a.status === 'throttled')).toHaveLength(7);
  });
});

describe('a check that did not happen costs nothing', () => {
  it('a server that is too busy says so, however often, and the right password still gets in', async () => {
    const w = await world();
    const busy = async () => { throw new TooBusy(); };
    for (let i = 0; i < 8; i += 1) expect((await attemptSignIn({ config: w.config, throttle: w.throttle, verify: busy, email: 'mara@example.com', password: 'right', address: '203.0.113.7', now: NOW })).status).toBe('busy');
    expect((await guess(w, 'mara@example.com', '203.0.113.7', 'right')).status).toBe('signed-in');
  });

  it('a check that fails gives the attempt back', async () => {
    const w = await world();
    const broken = async () => { throw new Error('out of memory'); };
    for (let i = 0; i < 8; i += 1) await expect(attemptSignIn({ config: w.config, throttle: w.throttle, verify: broken, email: 'mara@example.com', password: 'right', address: '203.0.113.7', now: NOW })).rejects.toThrow('out of memory');
    expect((await guess(w, 'mara@example.com', '203.0.113.7', 'right')).status).toBe('signed-in');
  });
});

describe('the balance: a colleague is not locked out by a stranger', () => {
  it('lets the right password in from another address while a stranger has used up their own five', async () => {
    const w = await world();
    for (let i = 0; i < 5; i += 1) await guess(w, 'mara@example.com', '203.0.113.7');
    expect((await guess(w, 'mara@example.com', '203.0.113.7')).status).toBe('throttled');
    const mara = await guess(w, 'mara@example.com', '192.0.2.44', 'right');
    expect(mara.status).toBe('signed-in');
  });

  it('does not count a right password as a failure', async () => {
    const w = await world();
    for (let i = 0; i < 40; i += 1) expect((await guess(w, 'mara@example.com', '192.0.2.44', 'right')).status).toBe('signed-in');
  });

  it('counts only the failures: four wrong, the right one, then one more wrong is still allowed, the next is not', async () => {
    const w = await world();
    for (let i = 0; i < 4; i += 1) await guess(w, 'mara@example.com', '192.0.2.44');
    expect((await guess(w, 'mara@example.com', '192.0.2.44', 'right')).status).toBe('signed-in');
    expect((await guess(w, 'mara@example.com', '192.0.2.44')).status).toBe('failed');
    expect((await guess(w, 'mara@example.com', '192.0.2.44')).status).toBe('throttled');
  });

  it('frees everything when the window has passed', async () => {
    const w = await world();
    for (let i = 0; i < 6; i += 1) await guess(w, 'mara@example.com', '203.0.113.7');
    const later = await attemptSignIn({ config: w.config, throttle: w.throttle, verify: w.verify, email: 'mara@example.com', password: 'right', address: '203.0.113.7', now: NOW + 900_001 });
    expect(later.status).toBe('signed-in');
  });

  it('answers a wrong password and an unknown email alike', async () => {
    const w = await world();
    expect(await guess(w, 'mara@example.com', '1.1.1.1')).toEqual({ status: 'failed', email: 'mara@example.com' });
    expect(await guess(w, 'nobody@example.com', '1.1.1.1')).toEqual({ status: 'failed', email: 'nobody@example.com' });
  });
});
