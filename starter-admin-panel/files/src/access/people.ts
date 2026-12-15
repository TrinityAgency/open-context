import type { Row, Source } from '@/components/admin/kit/admin-types';
import { pickRows } from '@/components/admin/kit/sample-source';
import type { AuthConfig } from '@/auth/config';

/** "mara.lind@example.com" is shown as "Mara Lind". */
export function nameOf(email: string): string {
  const words = (email.split('@')[0] ?? '').split(/[._-]+/).filter(Boolean);
  return words.map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(' ') || email;
}

/**
 * The Team page's rows: the people who can really sign in, read from ADMIN_USERS on every call, so the page and the sign-in
 * cannot disagree. It has `list` and `get` and nothing else, so the page offers no invite, role change or deactivation: to
 * add or remove a person, change ADMIN_USERS and restart the server. A hash is never a field of a row.
 */
export function peopleSource(read: () => AuthConfig): Source {
  const rows = (): Row[] => {
    const config = read();
    if (!config.ok) return [];
    return [...config.users.values()].map((person) => ({ id: person.email, name: nameOf(person.email), email: person.email, role: person.role, state: 'active' }));
  };
  return {
    async list(query) {
      return pickRows(rows(), query, ['name', 'email', 'role']);
    },
    async get(id) {
      return rows().find((row) => row.id === id) ?? null;
    },
  };
}
