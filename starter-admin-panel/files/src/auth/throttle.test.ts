// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { createSignInThrottle, THROTTLE_WINDOW_MINUTES } from './throttle';

const NOW = 1_000_000;

describe('createSignInThrottle', () => {
  it('exports the window it counts in, as the longest wait the page may name', () => {
    expect(THROTTLE_WINDOW_MINUTES).toBe(15);
    const throttle = createSignInThrottle({ perPair: 1 });
    expect(throttle.reserve('a@example.com', '10.0.0.1', NOW)).not.toBeNull();
    expect(throttle.reserve('a@example.com', '10.0.0.1', NOW + THROTTLE_WINDOW_MINUTES * 60_000)).toBeNull();
    expect(throttle.reserve('a@example.com', '10.0.0.1', NOW + THROTTLE_WINDOW_MINUTES * 60_000 + 1)).not.toBeNull();
  });

  it('reserves an attempt at once: the limit counts attempts in flight, not only the failed ones', () => {
    const throttle = createSignInThrottle({ perPair: 2 });
    expect(throttle.reserve('a@example.com', '10.0.0.1', NOW)).not.toBeNull();
    expect(throttle.reserve('a@example.com', '10.0.0.1', NOW)).not.toBeNull();
    expect(throttle.reserve('a@example.com', '10.0.0.1', NOW)).toBeNull();
  });

  it('keys an email in lower case and counts each of the three limits on its own', () => {
    const throttle = createSignInThrottle({ perPair: 2, perEmail: 3, perAddress: 4 });
    throttle.reserve('A@example.com', '10.0.0.1', NOW);
    throttle.reserve('a@example.com', '10.0.0.2', NOW);
    throttle.reserve('a@example.com', '10.0.0.3', NOW);
    expect(throttle.reserve('a@example.com', '10.0.0.4', NOW)).toBeNull(); // the email, from a new address
    throttle.reserve('b@example.com', '10.0.0.9', NOW);
    throttle.reserve('c@example.com', '10.0.0.9', NOW);
    throttle.reserve('d@example.com', '10.0.0.9', NOW);
    throttle.reserve('e@example.com', '10.0.0.9', NOW);
    expect(throttle.reserve('f@example.com', '10.0.0.9', NOW)).toBeNull(); // the address, with a new email
  });

  it('refuses without taking any count when one of the limits is full', () => {
    const throttle = createSignInThrottle({ perPair: 5, perEmail: 1, perAddress: 5 });
    throttle.reserve('a@example.com', '10.0.0.1', NOW);
    for (let i = 0; i < 10; i += 1) expect(throttle.reserve('a@example.com', '10.0.0.2', NOW)).toBeNull();
    expect(throttle.reserve('b@example.com', '10.0.0.2', NOW)).not.toBeNull(); // the address was never charged
  });

  it('gives the counts back on release', () => {
    const throttle = createSignInThrottle({ perPair: 1, perEmail: 1, perAddress: 1 });
    throttle.reserve('a@example.com', '10.0.0.1', NOW)?.release();
    expect(throttle.reserve('a@example.com', '10.0.0.1', NOW)).not.toBeNull();
  });

  it('works with no address: the email still counts', () => {
    const throttle = createSignInThrottle({ perPair: 2 });
    throttle.reserve('a@example.com', null, NOW);
    throttle.reserve('a@example.com', null, NOW);
    expect(throttle.reserve('a@example.com', null, NOW)).toBeNull();
  });

  it('frees a key when its attempts leave the window', () => {
    const throttle = createSignInThrottle({ perPair: 1, windowMs: 1000 });
    throttle.reserve('a@example.com', '10.0.0.1', NOW);
    expect(throttle.reserve('a@example.com', '10.0.0.1', NOW + 1000)).toBeNull();
    expect(throttle.reserve('a@example.com', '10.0.0.1', NOW + 1001)).not.toBeNull();
  });

  it('stays bounded against made-up emails, and never forgets a key that is at its limit', () => {
    const throttle = createSignInThrottle({ perPair: 2, perEmail: 2, perAddress: 100_000, maxKeys: 50 });
    throttle.reserve('target@example.com', '10.0.0.1', NOW);
    throttle.reserve('target@example.com', '10.0.0.1', NOW);
    for (let i = 0; i < 5000; i += 1) throttle.reserve(`made-up-${i}@example.com`, `10.1.${i % 250}.${i % 7}`, NOW + i);
    expect(throttle.size()).toBeLessThanOrEqual(3 * 50 + 3);
    expect(throttle.reserve('target@example.com', '10.0.0.1', NOW + 5000)).toBeNull();
  });
});
