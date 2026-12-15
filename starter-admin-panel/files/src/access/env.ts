import { readConfig, type AuthConfig } from '@/auth/config';
import { roles } from '@/components/admin/roles';

let last: { key: string; config: AuthConfig } | null = null;

/** The configuration of this server, read from its environment; the answer is kept while the two variables stay the same. */
export function getConfig(): AuthConfig {
  const key = `${process.env.ADMIN_USERS ?? ''}\n${process.env.ADMIN_SESSION_SECRET ?? ''}`;
  if (last?.key !== key) last = { key, config: readConfig(process.env, roles.map((role) => role.id)) };
  return last.config;
}
