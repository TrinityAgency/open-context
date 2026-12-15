// Passwords as scrypt hashes (OWASP's floor: N 2^17, r 8, p 1; a 16-byte salt and a 32-byte key). A password is
// compared in Unicode NFC, so the same word typed on two systems is the same password. hash-password.mjs beside it makes
// the same hashes from the command line.
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

export type ScryptHash = { N: number; r: number; p: number; salt: Buffer; key: Buffer };

const COST = { N: 131072, r: 8, p: 1 };
// Longer input is refused before hashing: a password is far shorter, and the work must stay bounded.
export const MAX_PASSWORD_LENGTH = 1024;
// The hash of a random password nobody kept: an unknown email's check runs against it, so it costs what a real check
// costs and tells nothing about which emails exist.
const DUMMY = 'scrypt:131072:8:1:51ihKg39T80khIMxvtGERw==:iJNhDYhlLNtOCP+8+81RppqK7oGDWg5Vml9bHhjtiQc=';

const B64 = /^[A-Za-z0-9+/]+={0,2}$/;

function decode64(text: string | undefined): Buffer | null {
  if (!text || !B64.test(text) || text.length % 4 !== 0) return null;
  return Buffer.from(text, 'base64');
}

function whole(text: string | undefined, min: number, max: number): number | null {
  if (!text || !/^[0-9]+$/.test(text)) return null;
  const n = Number(text);
  return n >= min && n <= max ? n : null;
}

/**
 * A hash this server can check: scrypt with at least the floor above, at most what one check can afford in memory
 * (N 2^20, r 16, p 4), a salt of 16 bytes or more and a key of 32 bytes. Anything else is null.
 */
export function parseHash(hash: string): ScryptHash | null {
  const parts = hash.split(':');
  if (parts.length !== 6 || parts[0] !== 'scrypt') return null;
  const N = whole(parts[1], 131072, 1048576);
  const r = whole(parts[2], 8, 16);
  const p = whole(parts[3], 1, 4);
  const salt = decode64(parts[4]);
  const key = decode64(parts[5]);
  if (N === null || (N & (N - 1)) !== 0 || r === null || p === null) return null;
  if (!salt || salt.length < 16 || !key || key.length !== 32) return null;
  return { N, r, p, salt, key };
}

function derive(password: string, salt: Buffer, cost: { N: number; r: number; p: number }): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password.normalize('NFC'), salt, 32, { ...cost, maxmem: 256 * cost.N * cost.r }, (error, key) =>
      error ? reject(error) : resolve(key),
    );
  });
}

export type Limiter = {
  run<T>(task: () => Promise<T>): Promise<{ ran: true; value: T } | { ran: false }>;
  running(): number;
  waiting(): number;
};

/**
 * Runs at most `max` tasks at once; the others wait in turn, and one that finds `queue` tasks already waiting is turned
 * away at once (`ran: false`).
 */
export function createLimiter(max: number, queue: number): Limiter {
  let active = 0;
  const waiting: (() => void)[] = [];
  const release = () => {
    const next = waiting.shift();
    if (next) next(); // the slot passes straight to the next task
    else active -= 1;
  };
  return {
    async run(task) {
      if (active < max) active += 1;
      else if (waiting.length >= queue) return { ran: false };
      else await new Promise<void>((resolve) => waiting.push(resolve));
      try {
        return { ran: true, value: await task() };
      } finally {
        release();
      }
    },
    running: () => active,
    waiting: () => waiting.length,
  };
}

// Each check holds 128 MiB and a worker thread for a moment: at most two run at once, 64 wait, and a sign-in beyond
// that is turned away unchecked, so a flood of attempts cannot exhaust the server's memory.
const checks = createLimiter(2, 64);

/** Too many checks are waiting already: nothing was checked, so nothing is known about the password. */
export class TooBusy extends Error {}

export async function hashPassword(password: string): Promise<string> {
  if (!password) throw new Error('an empty password cannot be hashed');
  if (password.length > MAX_PASSWORD_LENGTH) throw new Error(`a password is at most ${MAX_PASSWORD_LENGTH} characters`);
  const salt = randomBytes(16);
  const key = await derive(password, salt, COST);
  return `scrypt:${COST.N}:${COST.r}:${COST.p}:${salt.toString('base64')}:${key.toString('base64')}`;
}

/**
 * True only for the right password against a well-formed hash. An unknown person (no hash), a malformed hash, an empty
 * or overlong password all run the dummy check first, then give false: the answer and the work are the same. Throws
 * `TooBusy` when it could not look at all.
 */
export async function verifyPassword(password: string, hash: string | undefined): Promise<boolean> {
  const real = hash === undefined ? null : parseHash(hash);
  const target = real ?? parseHash(DUMMY);
  if (!target) throw new Error('the dummy hash is malformed');
  const usable = typeof password === 'string' && password.length > 0 && password.length <= MAX_PASSWORD_LENGTH;
  const check = await checks.run(() => derive(usable ? password : 'dummy password', target.salt, { N: target.N, r: target.r, p: target.p }));
  if (!check.ran) throw new TooBusy('too many sign-ins at once');
  return timingSafeEqual(check.value, target.key) && real !== null && usable;
}
