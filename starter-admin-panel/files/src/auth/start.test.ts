// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { readConfig } from './config';
import { startState } from './start';

const closed = readConfig({}, ['owner']);
const open = { ok: true, secret: 'x'.repeat(40), users: new Map() } as unknown as ReturnType<typeof readConfig>;
const help = [{ variable: 'ADMIN_USERS' as const, detail: 'is not set.', how: 'One entry per person.', command: 'pnpm hash-password you@example.com owner' }];

describe('startState', () => {
  it('is closed when nothing is set up, with the list in development and without it elsewhere', () => {
    expect(startState({ config: closed, next: '/admin', reason: null, help: [] })).toEqual({ status: 'not-set-up' });
    expect(startState({ config: closed, next: '/admin/orders', reason: 'ended', help })).toEqual({ status: 'not-set-up', help });
  });

  it('says why you are here: a reason first, then a page that was asked for, else nothing', () => {
    expect(startState({ config: open, next: '/admin', reason: 'signed-out', help: [] })).toEqual({ status: 'signed-out' });
    expect(startState({ config: open, next: '/admin/orders', reason: 'ended', help: [] })).toEqual({ status: 'ended' });
    expect(startState({ config: open, next: '/admin/orders', reason: null, help: [] })).toEqual({ status: 'asked' });
    expect(startState({ config: open, next: '/admin', reason: null, help: [] })).toEqual({ status: 'idle' });
  });
});
