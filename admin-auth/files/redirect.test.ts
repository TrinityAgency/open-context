// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { askedPath, reasonOf, safeNext, signInFor } from './redirect';

describe('safeNext', () => {
  it('keeps a path of the admin, with its query', () => {
    expect(safeNext('/admin')).toBe('/admin');
    expect(safeNext('/admin/orders')).toBe('/admin/orders');
    expect(safeNext('/admin/orders/ord-1?tab=open&sort=total')).toBe('/admin/orders/ord-1?tab=open&sort=total');
  });

  it.each([
    ['another site', 'https://example.org/admin'],
    ['a protocol-relative address', '//example.org/admin'],
    ['a slash and a backslash', '/\\example.org'],
    ['a backslash after the admin', '/admin\\..\\evil'],
    ['a path outside the admin', '/sign-in'],
    ['a path that only starts like the admin', '/administrator'],
    ['dots out of the admin', '/admin/../sign-in'],
    ['encoded dots out of the admin', '/admin/%2e%2e/sign-in'],
    ['a tab inside', '/ad\tmin'],
    ['a space in front', ' /admin'],
    ['a script address', 'javascript:alert(1)'],
    ['a relative path', 'admin/orders'],
    ['an empty text', ''],
    ['a number', 7],
    ['nothing', undefined],
    ['a very long path', `/admin/${'a'.repeat(3000)}`],
  ])('falls back to the front page for %s', (_what, asked) => {
    expect(safeNext(asked)).toBe('/admin');
  });

  it('gives back the parsed path, not the text that came in', () => {
    expect(safeNext('/admin/./orders#top')).toBe('/admin/orders');
  });
});

describe('askedPath and signInFor', () => {
  it('rebuilds the address that was asked for', () => {
    expect(askedPath(['orders', 'ord 1'], { tab: 'open', tag: ['a', 'b'] })).toBe('/admin/orders/ord%201?tab=open&tag=a&tag=b');
    expect(askedPath([], {})).toBe('/admin');
  });

  it('makes a sign-in address that comes back through safeNext', () => {
    const asked = askedPath(['team'], { q: 'a&b' });
    const next = new URL(signInFor(asked, '/sign-in'), 'http://x.invalid').searchParams.get('next');
    expect(safeNext(next)).toBe('/admin/team?q=a%26b');
  });
});

describe('the reason on the sign-in address', () => {
  it('puts the reason after next, and none when there is none', () => {
    expect(signInFor('/admin/orders', '/sign-in')).toBe('/sign-in?next=%2Fadmin%2Forders');
    expect(signInFor('/admin/orders', '/sign-in', 'ended')).toBe('/sign-in?next=%2Fadmin%2Forders&reason=ended');
  });

  it('knows two words and ignores anything else', () => {
    expect(reasonOf('ended')).toBe('ended');
    expect(reasonOf('signed-out')).toBe('signed-out');
    for (const other of ['Ended', 'ended ', 'asked', 'failed', '', ['ended'], 7, undefined, '<b>x</b>']) expect(reasonOf(other), String(other)).toBeNull();
  });
});
