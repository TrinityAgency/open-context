import { describe, expect, it } from 'vitest';
import type { AuthConfig } from '@/auth/config';
import { nameOf, peopleSource } from './people';

const config: AuthConfig = {
  ok: true,
  secret: 'x'.repeat(32),
  users: new Map([
    ['mara.lind@example.com', { email: 'mara.lind@example.com', role: 'owner', hash: 'scrypt:SECRET-HASH' }],
    ['jo.support@example.com', { email: 'jo.support@example.com', role: 'support', hash: 'scrypt:OTHER-HASH' }],
  ]),
};

describe('the people behind the Team page', () => {
  it('lists exactly the people in ADMIN_USERS, active, with a name made from the email', async () => {
    const { rows, total } = await peopleSource(() => config).list({});
    expect(total).toBe(2);
    expect(rows.map((row) => [row.id, row.name, row.role, row.state])).toEqual([
      ['mara.lind@example.com', 'Mara Lind', 'owner', 'active'],
      ['jo.support@example.com', 'Jo Support', 'support', 'active'],
    ]);
  });

  it('never carries a hash, in a list or a record', async () => {
    const source = peopleSource(() => config);
    expect(JSON.stringify(await source.list({}))).not.toMatch(/hash|scrypt|SECRET/i);
    expect(JSON.stringify(await source.get('mara.lind@example.com'))).not.toMatch(/hash|scrypt|SECRET/i);
  });

  it('can only be read: no create, update or remove', () => {
    const source = peopleSource(() => config);
    expect([source.create, source.update, source.remove]).toEqual([undefined, undefined, undefined]);
  });

  it('searches, finds one person and answers null for another', async () => {
    const source = peopleSource(() => config);
    expect((await source.list({ search: 'jo.' })).rows).toHaveLength(1);
    expect((await source.get('jo.support@example.com'))?.role).toBe('support');
    expect(await source.get('nobody@example.com')).toBeNull();
  });

  it('follows the settings as they are now, and is empty while the sign-in is closed', async () => {
    let now: AuthConfig = config;
    const source = peopleSource(() => now);
    now = { ok: false, problems: [] };
    expect((await source.list({})).total).toBe(0);
  });

  it('names a person from an email', () => {
    expect(nameOf('ada_lovelace-king@example.com')).toBe('Ada Lovelace King');
    expect(nameOf('@example.com')).toBe('@example.com');
  });
});
