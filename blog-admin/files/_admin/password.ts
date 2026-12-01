// Passwords as scrypt hashes (OWASP's floor: N 2^17, r 8, p 1; a 16-byte salt and a 32-byte key). A password is
// compared in Unicode NFC, so the same word typed on two systems is the same password. hash-password.mjs makes the
// same hashes from the command line.
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { parseHash } from './config';

const COST = { N: 131072, r: 8, p: 1 };
// Longer input is refused before hashing (never stored: an editor's password is far shorter).
const MAX_LENGTH = 1024;
// The hash of a random password nobody kept: an unknown editor's check runs against it, so it costs what a real
// check costs and tells nothing about which emails exist.
const DUMMY = 'scrypt:131072:8:1:51ihKg39T80khIMxvtGERw==:iJNhDYhlLNtOCP+8+81RppqK7oGDWg5Vml9bHhjtiQc=';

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
// that is refused like a wrong password (a flood of emails the per-email throttle never sees cannot exhaust memory).
const checks = createLimiter(2, 64);
export const passwordChecks = { running: () => checks.running(), waiting: () => checks.waiting() };

export async function hashPassword(password: string): Promise<string> {
  if (!password) throw new Error('blog-admin: an empty password cannot be hashed');
  if (password.length > MAX_LENGTH) throw new Error(`blog-admin: a password is at most ${MAX_LENGTH} characters`);
  const salt = randomBytes(16);
  const key = await derive(password, salt, COST);
  return `scrypt:${COST.N}:${COST.r}:${COST.p}:${salt.toString('base64')}:${key.toString('base64')}`;
}

// True only for the right password against a well-formed hash. An unknown editor (no hash), a malformed hash, an
// empty or overlong password all run the dummy check first, then give false.
export async function verifyPassword(password: string, hash: string | undefined): Promise<boolean> {
  const real = hash === undefined ? null : parseHash(hash);
  const target = real ?? parseHash(DUMMY)!;
  const usable = typeof password === 'string' && password.length > 0 && password.length <= MAX_LENGTH;
  const check = await checks.run(() => derive(usable ? password : 'blog-admin dummy', target.salt, { N: target.N, r: target.r, p: target.p }));
  if (!check.ran) return false;
  return timingSafeEqual(check.value, target.key) && real !== null && usable;
}
