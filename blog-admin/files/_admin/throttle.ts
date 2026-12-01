import { normalizeEmail } from './config';

// Failed sign-ins per key, in this server process's memory: after `limit` failures within `windowMs` a key is blocked
// until the oldest of them leaves the window (a sliding window). One process only: behind several server instances
// each keeps its own count. Once more than `maxKeys` keys are tracked, keys whose failures have all left the window
// are forgotten; a key with a failure inside the window is never dropped, so a flood of other keys cannot free it.

export type Throttle = {
  blocked(key: string, now: number): boolean;
  fail(key: string, now: number): void;
  clear(key: string): void;
  size(): number;
};

export function createThrottle(options: { limit: number; windowMs: number; maxKeys?: number }): Throttle {
  const { limit, windowMs, maxKeys = 10_000 } = options;
  const failures = new Map<string, number[]>();
  const inWindow = (t: number, now: number) => now - t <= windowMs;
  const recent = (key: string, now: number) => (failures.get(key) ?? []).filter((t) => inWindow(t, now));

  return {
    blocked(key, now) {
      return recent(key, now).length >= limit;
    },
    fail(key, now) {
      // the newest `limit` failures are all a block needs
      failures.set(key, [...recent(key, now), now].slice(-limit));
      if (failures.size <= maxKeys) return;
      for (const [k, times] of failures) if (!times.some((t) => inWindow(t, now))) failures.delete(k);
    },
    clear(key) {
      failures.delete(key);
    },
    size() {
      return failures.size;
    },
  };
}

export type SignInThrottle = {
  /** Whether a sign-in for this email, from this address (null when the server cannot tell), is refused now. */
  blocked(email: string, address: string | null, now: number): boolean;
  /** Counts a failed sign-in, for an unknown email too (otherwise a block would tell which emails exist). */
  fail(email: string, address: string | null, now: number): void;
  /** A successful sign-in clears its email's count; the address keeps its own. */
  succeed(email: string): void;
};

/**
 * Spec §5.3: failures slowed per email and per address. Each is counted on its own, never by the pair: a client that
 * changes its address (or forges the header that names it) stays blocked for the email, and one that tries many emails
 * from one address is blocked there. An email is blocked after 5 failures in 15 minutes (R59), an address after 20
 * (several editors may share one office address).
 */
export function createSignInThrottle(options: { perEmail?: number; perAddress?: number; windowMs?: number; maxKeys?: number } = {}): SignInThrottle {
  const { perEmail = 5, perAddress = 20, windowMs = 900_000, maxKeys } = options;
  const emails = createThrottle({ limit: perEmail, windowMs, maxKeys });
  const addresses = createThrottle({ limit: perAddress, windowMs, maxKeys });
  return {
    blocked(email, address, now) {
      return emails.blocked(normalizeEmail(email), now) || (address !== null && addresses.blocked(address, now));
    },
    fail(email, address, now) {
      emails.fail(normalizeEmail(email), now);
      if (address !== null) addresses.fail(address, now);
    },
    succeed(email) {
      emails.clear(normalizeEmail(email));
    },
  };
}
