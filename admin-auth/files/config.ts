// The sign-in's configuration, read from the environment and nowhere else. Anything missing or malformed gives
// `ok: false`, in every environment: the admin then stays closed (deny by default). There is no default user, no
// default password and no default secret.
//
//   ADMIN_USERS           one entry per person, separated by commas, each entry  email:role:hash
//                         role: the id of a role in src/components/admin/modules.ts
//                         hash: scrypt:<N>:<r>:<p>:<salt base64>:<key base64>, made by `pnpm hash-password`
//   ADMIN_SESSION_SECRET  32 characters or more; signs the session cookie (changing it signs everyone out)
import { parseHash } from './password';

export const SECRET_MIN_LENGTH = 32;

export type Variable = 'ADMIN_USERS' | 'ADMIN_SESSION_SECRET';
export type Problem = { variable: Variable; kind: 'missing' | 'invalid'; detail: string };
export type Person = { email: string; role: string; hash: string };
export type AuthConfig = { ok: true; secret: string; users: ReadonlyMap<string, Person> } | { ok: false; problems: readonly Problem[] };

/** An email as the list holds it, and as the throttle and the session cookie key it. */
export function normalizeEmail(email: string): string {
  return String(email).trim().toLowerCase();
}

type Env = Readonly<Record<string, string | undefined>>;

/** The people in ADMIN_USERS, or what is wrong with it. A detail never repeats a hash. */
function readUsers(text: string | undefined, roles: readonly string[]): { users: Map<string, Person> } | { problem: Problem } {
  const invalid = (detail: string) => ({ problem: { variable: 'ADMIN_USERS', kind: 'invalid', detail } as const });
  const entries = (text ?? '').split(',').map((entry) => entry.trim()).filter(Boolean);
  if (entries.length === 0) return { problem: { variable: 'ADMIN_USERS', kind: 'missing', detail: 'It is not set.' } };
  const users = new Map<string, Person>();
  for (const [index, entry] of entries.entries()) {
    const where = `Entry ${index + 1}`;
    const [email = '', role = '', ...rest] = entry.split(':');
    const hash = rest.join(':');
    const mail = normalizeEmail(email);
    if (!/^[^\s@,:]+@[^\s@,:]+$/.test(mail)) return invalid(`${where} does not start with an email. The form is email:role:hash.`);
    if (!roles.includes(role)) return invalid(`${where} names the role "${role.slice(0, 40)}", which is not one of: ${roles.join(', ')}.`);
    if (!parseHash(hash)) return invalid(`${where} has no hash this server can check. Make one with: pnpm hash-password`);
    if (users.has(mail)) return invalid(`${where} repeats an email that is in the list already.`);
    users.set(mail, { email: mail, role, hash });
  }
  return { users };
}

/** Whether the session cookie is marked `Secure`: in production, always. */
export function secureCookies(env: Env = process.env): boolean {
  return env.NODE_ENV === 'production';
}

/** `roles`: the ids of the roles the admin knows (modules.ts), so a person cannot hold a role that does not exist. */
export function readConfig(env: Env, roles: readonly string[]): AuthConfig {
  const problems: Problem[] = [];
  const found = readUsers(env.ADMIN_USERS, roles);
  if ('problem' in found) problems.push(found.problem);
  const secret = env.ADMIN_SESSION_SECRET ?? '';
  if (secret.length === 0) problems.push({ variable: 'ADMIN_SESSION_SECRET', kind: 'missing', detail: 'It is not set.' });
  else if (secret.length < SECRET_MIN_LENGTH) problems.push({ variable: 'ADMIN_SESSION_SECRET', kind: 'invalid', detail: `It has ${secret.length} characters; it needs ${SECRET_MIN_LENGTH} or more.` });
  if (problems.length > 0 || !('users' in found)) return { ok: false, problems };
  return { ok: true, secret, users: found.users };
}
