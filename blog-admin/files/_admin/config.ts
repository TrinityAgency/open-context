// The dashboard's configuration, read from the server's environment and nowhere else (this file alone reads
// process.env). Anything missing or malformed gives `ok: false` in every environment: the dashboard then says it is
// not configured, and every action refuses (fail closed).
//
//   BLOG_ADMIN_USERS          email:hash pairs separated by commas; a hash from hash-password.mjs
//                             (scrypt:<N>:<r>:<p>:<salt base64>:<key base64>)
//   BLOG_ADMIN_SECRET         at least 32 characters; signs the session cookie (changing it ends every session)
//   BLOG_ADMIN_STORE          folder | github (no default: a folder store on a host that builds on push loses edits)
//   BLOG_ADMIN_FOLDER_ROOT    the project's folder the folder store writes into (folder; relative to the server's
//                             folder, which it is when unset); never inside a build's output (.next): a standalone
//                             server runs in .next/standalone, and the next build deletes what was saved there
//   BLOG_ADMIN_GITHUB_REPO    owner/name (github)
//   BLOG_ADMIN_GITHUB_BRANCH  the branch to commit to (github; main when unset)
//   BLOG_ADMIN_GITHUB_TOKEN   a fine-grained token with contents read and write on that repository (github)
import { resolve, sep } from 'node:path';

export type StoreConfig = { kind: 'folder'; root: string } | { kind: 'github'; repo: string; branch: string; token: string };

export type AdminConfig =
  | { ok: true; users: Map<string, string>; secret: string; store: StoreConfig }
  | { ok: false; reason: 'users' | 'secret' | 'store' };

export const SECRET_MIN_LENGTH = 32;

export type ScryptHash = { N: number; r: number; p: number; salt: Buffer; key: Buffer };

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

// A hash the dashboard can check: scrypt with at least OWASP's floor (N 2^17, r 8, p 1), at most what one check can
// afford in memory (N 2^20, r 16, p 4), a salt of 16 bytes or more and a key of 32 bytes. Anything else is null.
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

/** An email as the editors list holds it, and as the throttle and the session cookie key it. */
export function normalizeEmail(email: string): string {
  return String(email).trim().toLowerCase();
}

function readUsers(text: string | undefined): Map<string, string> | null {
  const users = new Map<string, string>();
  for (const raw of (text ?? '').split(',')) {
    const pair = raw.trim();
    if (!pair) continue;
    const colon = pair.indexOf(':');
    if (colon < 0) return null;
    const email = normalizeEmail(pair.slice(0, colon));
    const hash = pair.slice(colon + 1).trim();
    if (!/^[^\s@]+@[^\s@]+$/.test(email) || users.has(email) || !parseHash(hash)) return null;
    users.set(email, hash);
  }
  return users.size ? users : null;
}

const REPO = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;
const BRANCH = /^[A-Za-z0-9_][A-Za-z0-9_./-]*$/;

function readStore(env: Record<string, string | undefined>): StoreConfig | null {
  const kind = env.BLOG_ADMIN_STORE?.trim();
  if (kind === 'folder') {
    // turbopackIgnore: the folder is written at run time; nothing in it belongs in the build's file trace.
    const root = resolve(/*turbopackIgnore: true*/ env.BLOG_ADMIN_FOLDER_ROOT?.trim() || '.');
    return root.split(sep).includes('.next') ? null : { kind: 'folder', root };
  }
  if (kind !== 'github') return null;
  const repo = env.BLOG_ADMIN_GITHUB_REPO?.trim() ?? '';
  const branch = env.BLOG_ADMIN_GITHUB_BRANCH?.trim() || 'main';
  const token = env.BLOG_ADMIN_GITHUB_TOKEN?.trim() ?? '';
  if (!REPO.test(repo) || repo.split('/').some((s) => s === '.' || s === '..')) return null;
  if (!BRANCH.test(branch) || branch.includes('..') || branch.endsWith('/')) return null;
  if (!token) return null;
  return { kind: 'github', repo, branch, token };
}

/** Whether the session cookie is marked `Secure`: in production (`NODE_ENV`), as R59 asks. */
export function secureCookies(env: Record<string, string | undefined> = process.env): boolean {
  return env.NODE_ENV === 'production';
}

export function readConfig(env: Record<string, string | undefined> = process.env): AdminConfig {
  const users = readUsers(env.BLOG_ADMIN_USERS);
  if (!users) return { ok: false, reason: 'users' };
  const secret = env.BLOG_ADMIN_SECRET ?? '';
  if (secret.length < SECRET_MIN_LENGTH) return { ok: false, reason: 'secret' };
  const store = readStore(env);
  if (!store) return { ok: false, reason: 'store' };
  return { ok: true, users, secret, store };
}
