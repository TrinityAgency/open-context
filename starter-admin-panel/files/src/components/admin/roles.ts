import type { Role } from './kit/admin-types';

// Who may do what: permission ids, "orders.*" for a whole module, "*" for everything. What is not granted is denied.
// ADMIN_USERS gives each person one of these ids; sign-in refuses a role that is not here. Kept apart from modules.ts so
// that the sign-in can read it without loading the modules. A viewer has no calendar: it holds addresses and door codes.
export const roles: readonly Role[] = [
  { id: 'owner', label: 'Owner', grants: ['*'] },
  { id: 'manager', label: 'Manager', grants: ['orders.*', 'customers.*', 'calendar.*', 'inventory.*', 'pipeline.*', 'analytics.read', 'team.read', 'audit.read', 'settings.read'] },
  { id: 'support', label: 'Support', grants: ['orders.read', 'orders.note', 'orders.ship', 'customers.read', 'customers.edit', 'calendar.read', 'calendar.answer', 'calendar.move', 'calendar.edit', 'inventory.read'] },
  { id: 'viewer', label: 'Viewer', grants: ['orders.read', 'customers.read', 'inventory.read', 'pipeline.read', 'analytics.read'] },
];
