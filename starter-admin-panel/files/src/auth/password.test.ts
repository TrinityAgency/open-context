// @vitest-environment node
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { createLimiter, hashPassword, MAX_PASSWORD_LENGTH, parseHash, verifyPassword } from './password';

const script = fileURLToPath(new URL('./hash-password.mjs', import.meta.url));

// Each real check is scrypt at full cost: on a busy machine a test of several takes longer than the usual five seconds.
describe('passwords', { timeout: 30_000 }, () => {
  it('accepts the right password and nothing else', async () => {
    const hash = await hashPassword('a long and sensible phrase');
    expect(parseHash(hash)).not.toBeNull();
    expect(await verifyPassword('a long and sensible phrase', hash)).toBe(true);
    expect(await verifyPassword('a long and sensible phrasf', hash)).toBe(false);
    expect(await verifyPassword('', hash)).toBe(false);
  });

  it('makes a different hash each time, and compares in NFC', async () => {
    const [one, two] = await Promise.all([hashPassword('café au lait'), hashPassword('café au lait')]);
    expect(one).not.toBe(two);
    expect(await verifyPassword('café au lait', one)).toBe(true);
  });

  it('refuses an unknown person, a malformed hash and an overlong password, without a hint of which', async () => {
    const hash = await hashPassword('right');
    expect(await verifyPassword('right', undefined)).toBe(false);
    expect(await verifyPassword('right', 'scrypt:1:1:1:AAAA:AAAA')).toBe(false);
    expect(await verifyPassword('right', 'plain text')).toBe(false);
    expect(await verifyPassword('x'.repeat(MAX_PASSWORD_LENGTH + 1), hash)).toBe(false);
  });

  it('refuses hashes below the cost floor or above what a check can afford', () => {
    const salt = Buffer.alloc(16, 1).toString('base64');
    const key = Buffer.alloc(32, 2).toString('base64');
    expect(parseHash(`scrypt:131072:8:1:${salt}:${key}`)).not.toBeNull();
    expect(parseHash(`scrypt:16384:8:1:${salt}:${key}`)).toBeNull();
    expect(parseHash(`scrypt:2097152:8:1:${salt}:${key}`)).toBeNull();
    expect(parseHash(`scrypt:131073:8:1:${salt}:${key}`)).toBeNull();
    expect(parseHash(`scrypt:131072:8:1:${Buffer.alloc(8).toString('base64')}:${key}`)).toBeNull();
    expect(parseHash(`bcrypt:131072:8:1:${salt}:${key}`)).toBeNull();
  });

  it('is made the same way by pnpm hash-password', () => {
    const line = execFileSync(process.execPath, [script, 'Ada.Lovelace@Example.com', 'owner'], { input: 'a phrase from a pipe\n', encoding: 'utf8' }).trim();
    expect(line.startsWith('ada.lovelace@example.com:owner:scrypt:')).toBe(true);
    return verifyPassword('a phrase from a pipe', line.split(':').slice(2).join(':')).then((right) => expect(right).toBe(true));
  });

  it('refuses a password in an argument and a half-given entry', () => {
    expect(() => execFileSync(process.execPath, [script, 'only-an-email@example.com'], { input: 'x', stdio: 'pipe' })).toThrow();
    expect(() => execFileSync(process.execPath, [script, 'a@example.com', 'owner', 'secret'], { input: 'x', stdio: 'pipe' })).toThrow();
  });
});

describe('the limiter', () => {
  it('runs two at once, queues the rest and turns away what does not fit', async () => {
    const limiter = createLimiter(1, 1);
    let release = () => {};
    const first = limiter.run(() => new Promise<string>((resolve) => (release = () => resolve('first'))));
    const second = limiter.run(async () => 'second');
    expect(await limiter.run(async () => 'third')).toEqual({ ran: false });
    release();
    expect(await first).toEqual({ ran: true, value: 'first' });
    expect(await second).toEqual({ ran: true, value: 'second' });
  });
});
