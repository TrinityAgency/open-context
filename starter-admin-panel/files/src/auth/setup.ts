import type { AuthConfig, Variable } from './config';

export type SetupHelp = { variable: Variable; detail: string; how: string; command: string };

const COMMANDS: Record<Variable, string> = {
  ADMIN_USERS: 'pnpm hash-password you@example.com owner',
  ADMIN_SESSION_SECRET: 'openssl rand -base64 32',
};

const HOW: Record<Variable, string> = {
  ADMIN_USERS: 'One entry per person, separated by commas: email:role:hash. Make an entry with:',
  ADMIN_SESSION_SECRET: 'At least 32 random characters. Make one with:',
};

/**
 * What the sign-in page tells about a configuration that does not open the admin. In development: each variable, what is
 * wrong with it and the command that makes it. In production: nothing, because a stranger learns from it how the
 * server is set up; the person who runs it reads the same list in development.
 */
export function setupHelp(config: AuthConfig, development: boolean): SetupHelp[] {
  if (config.ok || !development) return [];
  return config.problems.map((problem) => ({ variable: problem.variable, detail: problem.detail, how: HOW[problem.variable], command: COMMANDS[problem.variable] }));
}
