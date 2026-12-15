// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const sent = vi.hoisted(() => ({ headers: new Map<string, string>() }));
vi.mock('next/headers', () => ({ headers: async () => ({ get: (name: string) => sent.headers.get(name.toLowerCase()) ?? null }) }));

const { requestAddress } = await import('./request');

describe('requestAddress', () => {
  beforeEach(() => sent.headers.clear());

  it('takes the last X-Forwarded-For entry: the one the nearest proxy wrote', async () => {
    sent.headers.set('x-forwarded-for', '198.51.100.1, 203.0.113.7');
    expect(await requestAddress()).toBe('203.0.113.7');
  });

  it('falls back to X-Real-IP, then to nothing', async () => {
    sent.headers.set('x-real-ip', ' 192.0.2.44 ');
    expect(await requestAddress()).toBe('192.0.2.44');
    sent.headers.clear();
    expect(await requestAddress()).toBeNull();
    sent.headers.set('x-forwarded-for', ' , ');
    expect(await requestAddress()).toBeNull();
  });

  it('keeps at most 64 characters', async () => {
    sent.headers.set('x-forwarded-for', 'a'.repeat(500));
    expect(await requestAddress()).toBe('a'.repeat(64));
  });
});
