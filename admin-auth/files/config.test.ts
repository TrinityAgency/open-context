// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { normalizeEmail, readConfig, secureCookies } from './config';
import { setupHelp } from './setup';

const ROLES = ['owner', 'support'];
const SALT = Buffer.alloc(16, 3).toString('base64');
const KEY = Buffer.alloc(32, 4).toString('base64');
const HASH = `scrypt:131072:8:1:${SALT}:${KEY}`;
const SECRET = 'x'.repeat(32);

describe('readConfig', () => {
  it('stays closed with no settings: there is no default user, password or secret', () => {
    const config = readConfig({}, ROLES);
    expect(config.ok).toBe(false);
    if (!config.ok) expect(config.problems.map((p) => [p.variable, p.kind])).toEqual([['ADMIN_USERS', 'missing'], ['ADMIN_SESSION_SECRET', 'missing']]);
  });

  it('reads people with their roles and a secret', () => {
    const config = readConfig({ ADMIN_USERS: ` Mara.Lind@Example.com:owner:${HASH} , jo@example.com:support:${HASH}`, ADMIN_SESSION_SECRET: SECRET }, ROLES);
    expect(config.ok).toBe(true);
    if (config.ok) {
      expect([...config.users.keys()]).toEqual(['mara.lind@example.com', 'jo@example.com']);
      expect(config.users.get('jo@example.com')).toEqual({ email: 'jo@example.com', role: 'support', hash: HASH });
    }
  });

  it.each([
    ['no role', `a@example.com:${HASH}`],
    ['a role that does not exist', `a@example.com:boss:${HASH}`],
    ['a weak hash', 'a@example.com:owner:scrypt:1024:8:1:AAAA:AAAA'],
    ['no hash', 'a@example.com:owner:'],
    ['no email', `owner:${HASH}`],
    ['one email twice', `a@example.com:owner:${HASH},A@example.com:support:${HASH}`],
  ])('refuses %s', (_what, users) => {
    expect(readConfig({ ADMIN_USERS: users, ADMIN_SESSION_SECRET: SECRET }, ROLES).ok).toBe(false);
  });

  it('refuses a short secret', () => {
    const config = readConfig({ ADMIN_USERS: `a@example.com:owner:${HASH}`, ADMIN_SESSION_SECRET: 'short' }, ROLES);
    expect(config.ok).toBe(false);
    if (!config.ok) expect(config.problems).toEqual([expect.objectContaining({ variable: 'ADMIN_SESSION_SECRET', kind: 'invalid' })]);
  });

  it('never repeats a hash in what it says about a problem', () => {
    const config = readConfig({ ADMIN_USERS: `a@example.com:boss:${HASH}`, ADMIN_SESSION_SECRET: SECRET }, ROLES);
    expect(JSON.stringify(config)).not.toContain(KEY);
  });

  it('marks cookies Secure in production only', () => {
    expect(secureCookies({ NODE_ENV: 'production' })).toBe(true);
    expect(secureCookies({ NODE_ENV: 'development' })).toBe(false);
  });

  it('keys emails in lower case', () => {
    expect(normalizeEmail('  Mara@Example.COM ')).toBe('mara@example.com');
  });
});

describe('setupHelp', () => {
  const closed = readConfig({}, ROLES);

  it('names the variables and the commands in development', () => {
    const help = setupHelp(closed, true);
    expect(help.map((item) => item.variable)).toEqual(['ADMIN_USERS', 'ADMIN_SESSION_SECRET']);
    expect(help[0]?.command).toContain('pnpm hash-password');
    for (const item of help) expect(item.how.length, item.variable).toBeGreaterThan(10);
  });

  it('says nothing about the setup in production', () => {
    expect(setupHelp(closed, false)).toEqual([]);
  });
});
