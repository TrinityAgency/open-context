import { describe, expect, it } from 'vitest';
import type { AdminModule, Source } from './kit/admin-types';
import { admin } from './modules';
import { roles } from './roles';

// Every module folder under ./modules, whether it came from a template or from `conduct.mjs new`.
declare global {
  interface ImportMeta {
    glob<T>(pattern: string, options: { eager: true }): Record<string, T>;
  }
}
const found = import.meta.glob<Record<string, unknown>>('./modules/*/module.ts', { eager: true });

const nothing: Source = { list: async () => ({ rows: [], total: 0 }), get: async () => null };

function modulesOnDisk(): AdminModule[] {
  return Object.entries(found).map(([path, exported]) => {
    const id = path.split('/')[2] ?? '';
    const make = exported[id.replace(/-([a-z0-9])/g, (_, letter: string) => letter.toUpperCase())];
    if (typeof make !== 'function') throw new Error(`${path} exports no function named after its folder`);
    return (make as (options: { source: Source }) => AdminModule)({ source: nothing });
  });
}

const grants = (permission: string, role: { grants: readonly string[] }): boolean =>
  role.grants.includes('*') || role.grants.includes(permission) || role.grants.includes(`${permission.split('.')[0]}.*`);

// What only an owner may do. A new module's action must either be given to a role in modules.ts or be named here on
// purpose; otherwise the owner's "*" would hide that nobody else can use it.
const OWNER_ONLY = new Set(['team.invite', 'team.role', 'team.deactivate', 'settings.edit', 'customers.archive']);
const others = roles.filter((role) => !role.grants.includes('*'));

describe('the roles', () => {
  it('are owner, manager, support and viewer, and the owner has everything', () => {
    expect(roles.map((role) => role.id)).toEqual(['owner', 'manager', 'support', 'viewer']);
    expect(roles[0]?.grants).toEqual(['*']);
  });

  it('cover every action of every module: a role besides the owner holds it, or it is owner-only on purpose', () => {
    const lonely: string[] = [];
    for (const mod of modulesOnDisk()) {
      for (const action of mod.actions ?? []) {
        if (!others.some((role) => grants(action.access, role)) && !OWNER_ONLY.has(action.access)) lonely.push(`${mod.id}: ${action.id} needs ${action.access}`);
      }
    }
    expect(lonely).toEqual([]);
  });

  it('give nothing the modules do not declare, and the owner-only list names real permissions', () => {
    const declared = new Set(modulesOnDisk().flatMap((mod) => mod.access.permissions.map((permission) => permission.id)));
    for (const role of roles) for (const grant of role.grants) if (grant !== '*' && !grant.endsWith('.*')) expect(declared, `${role.id}: ${grant}`).toContain(grant);
    for (const permission of OWNER_ONLY) expect(declared, permission).toContain(permission);
  });

  it('keep the team, the audit trail and the settings from support and viewers', () => {
    for (const id of ['support', 'viewer']) {
      const role = roles.find((one) => one.id === id);
      for (const permission of ['team.read', 'audit.read', 'settings.read']) expect(role && grants(permission, role), `${id}: ${permission}`).toBe(false);
    }
  });

  it('start together: the conductor accepts the list', () => {
    expect(admin.base).toBe('/admin');
  });
});
