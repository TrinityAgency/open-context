import { normalizeEmail } from './config';

// Sign-in attempts, counted in this server process's memory. An attempt is counted when it is reserved, before the slow
// password check starts, and given back only when the password was right. So the limits hold for attempts in flight as
// well as finished ones: parallel guesses cannot all get through while the first is still being hashed.
//
// Three limits, each over a sliding window (15 minutes), each counted on its own:
//   a pair     one email from one address, 5 attempts: one place guessing at one account is stopped at once
//   an email   30 attempts from anywhere: bounds a spread-out guesser; a stranger at their own address cannot lock a
//              colleague out (the pair is the stranger's own), only a guesser with many addresses can, and that costs them
//   an address 20 attempts for any email: stops spraying one password over many emails
// A right password costs nothing, because its reservation is released. One process only: behind several server instances
// each keeps its own counts. Memory is bounded (`maxKeys` per limit): when it is full, keys that block nobody yet are
// forgotten oldest first, and a key at its limit is never forgotten, so a flood of made-up emails cannot free it.

/** The window of every limit, in minutes: the longest a refused person can have to wait (a refused attempt is not counted, so it may be less). */
export const THROTTLE_WINDOW_MINUTES = 15;

type Window = {
  /** Takes one count for `key` when there is room; false, taking nothing, when there is not. */
  room(key: string, now: number): boolean;
  take(key: string, now: number): void;
  give(key: string, at: number): void;
  size(): number;
};

function createWindow(options: { limit: number; windowMs: number; maxKeys: number }): Window {
  const { limit, windowMs, maxKeys } = options;
  const keys = new Map<string, number[]>();
  const recent = (key: string, now: number) => (keys.get(key) ?? []).filter((at) => now - at <= windowMs);

  return {
    room: (key, now) => recent(key, now).length < limit,
    take(key, now) {
      const list = [...recent(key, now), now];
      keys.delete(key); // re-added last: the map stays in the order of last use
      keys.set(key, list);
      if (keys.size <= maxKeys) return;
      for (const [other, times] of keys) {
        if (keys.size <= maxKeys) break;
        if (other !== key && times.filter((at) => now - at <= windowMs).length < limit) keys.delete(other);
      }
    },
    give(key, at) {
      const list = keys.get(key);
      const index = list?.indexOf(at) ?? -1;
      if (!list || index < 0) return;
      list.splice(index, 1);
      if (list.length === 0) keys.delete(key);
    },
    size: () => keys.size,
  };
}

export type Reservation = {
  /** The password was right: give this attempt's counts back. */
  release(): void;
};

export type SignInThrottle = {
  /**
   * Reserves one attempt for this email from this address (null when the server cannot tell), or returns null: some limit is
   * full, and nothing was counted. Call it before the password check, release the reservation when the password was right.
   */
  reserve(email: string, address: string | null, now: number): Reservation | null;
  /** How many keys are held, for tests. */
  size(): number;
};

export function createSignInThrottle(options: { perPair?: number; perEmail?: number; perAddress?: number; windowMs?: number; maxKeys?: number } = {}): SignInThrottle {
  const { perPair = 5, perEmail = 30, perAddress = 20, windowMs = THROTTLE_WINDOW_MINUTES * 60_000, maxKeys = 10_000 } = options;
  const pairs = createWindow({ limit: perPair, windowMs, maxKeys });
  const emails = createWindow({ limit: perEmail, windowMs, maxKeys });
  const addresses = createWindow({ limit: perAddress, windowMs, maxKeys });

  return {
    reserve(email, address, now) {
      const who = normalizeEmail(email);
      const pair = `${who}\n${address ?? ''}`;
      // Without an address the pair is the email alone: the strictest limit still holds for it.
      if (!pairs.room(pair, now) || !emails.room(who, now) || (address !== null && !addresses.room(address, now))) return null;
      pairs.take(pair, now);
      emails.take(who, now);
      if (address !== null) addresses.take(address, now);
      return {
        release() {
          pairs.give(pair, now);
          emails.give(who, now);
          if (address !== null) addresses.give(address, now);
        },
      };
    },
    size: () => pairs.size() + emails.size() + addresses.size(),
  };
}
