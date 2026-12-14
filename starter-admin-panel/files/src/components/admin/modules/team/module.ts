import {
  defineModule,
  staleRecord,
  type Context,
  type Action,
  type ActionResult,
  type AdminModule,
  type Field,
  type Option,
  type Row,
  type Source,
  type Tone,
  type Value,
} from './admin-types';
import { TEAM_LABELS, type TeamLabels } from './labels';

export type TeamOptions = {
  /** Where the members live. Rows carry the fields listed in README.md. */
  source: Source;
  /** Replace single texts; the rest stay English. */
  labels?: Partial<TeamLabels>;
  /** The roles a member can have. The values must be the ids of the roles you give the admin. Default: owner, manager, support, viewer. */
  roles?: readonly Option[];
};

/** Before the first write of an action on several rows: every one is still as it was read, so a refusal leaves nothing half done. */
async function unchanged(source: Source, rows: readonly Row[]): Promise<void> {
  for (const row of rows) {
    if (JSON.stringify(await source.get(row.id)) !== JSON.stringify(row)) throw staleRecord(row.id);
  }
}

/**
 * Whether the user may give this role: it must be a role the admin knows, and everything it grants must be something the
 * user holds themselves. A role the admin does not know, or an admin that knows no roles, is refused.
 */
function mayGive(ctx: Context, roleId: string): { ok: true } | { ok: false; unknown: true } | { ok: false; unknown: false; role: string; /** Undefined: everything. */ permission: string | undefined } {
  const role = ctx.admin.roles.find((one) => one.id === roleId);
  if (!role) return { ok: false, unknown: true };
  // A whole grant ("orders.*", "*") also holds what is installed tomorrow, so only who has it whole may give it.
  const lacking = role.grants.find((grant) => !ctx.can(grant));
  if (lacking === undefined) return { ok: true };
  const permission = ctx.admin.modules.flatMap((one) => one.permissions).find((one) => one.id === lacking)?.label
    ?? ctx.admin.modules.find((one) => `${one.id}.*` === lacking)?.title;
  return { ok: false, unknown: false, role: role.label, permission };
}

const text = (value: Value | undefined): string => (typeof value === 'string' ? value : '');

export function team(options: TeamOptions): AdminModule {
  const L: TeamLabels = { ...TEAM_LABELS, ...options.labels };
  const { source } = options;
  const option = (value: string, label: string, tone?: Tone): Option => ({ value, label, ...(tone ? { tone } : {}) });
  const roles: readonly Option[] = options.roles ?? [
    option('owner', L.roleOwner), option('manager', L.roleManager), option('support', L.roleSupport), option('viewer', L.roleViewer),
  ];
  const roleLabel = (value: string): string => roles.find((role) => role.value === value)?.label ?? value;

  const fields: readonly Field[] = [
    { key: 'name', label: L.fieldName, kind: 'person', sortable: true },
    { key: 'email', label: L.fieldEmail, kind: 'email', sortable: true, edit: { required: true, maxLength: 120 } },
    { key: 'role', label: L.fieldRole, kind: 'status', filterable: true, sortable: true, options: roles, edit: { required: true } },
    { key: 'lastSeen', label: L.fieldLastSeen, kind: 'datetime', sortable: true },
    {
      key: 'state', label: L.fieldState, kind: 'status', filterable: true,
      options: [option('active', L.stateActive, 'good'), option('invited', L.stateInvited, 'info'), option('deactivated', L.stateDeactivated, 'neutral')],
    },
  ];

  const names = (rows: readonly Row[]): string => (rows.length <= 3 ? rows.map((row) => text(row.name)).join(', ') : `${rows.length} ${L.many}`);
  const isYou = (row: Row, ctx: { user: { id: string; email: string } }): boolean =>
    row.id === ctx.user.id || text(row.email).toLowerCase() === ctx.user.email.toLowerCase();
  /** "ines.corvo@example.com" is shown as "Ines Corvo" until the person signs in and gives a name. */
  const nameFrom = (email: string): string =>
    (email.split('@')[0] ?? email).split(/[._-]+/).filter(Boolean).map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(' ');

  /** The sentence that says why this role may not be given, or null when it may. */
  const refuseRole = (ctx: Context, roleId: string): string | null => {
    const verdict = mayGive(ctx, roleId);
    if (verdict.ok) return null;
    return verdict.unknown ? L.errorRoleUnknown : L.errorRoleAbove(verdict.role, verdict.permission ?? L.everyPermission);
  };

  /** The sentence that says why this member is out of reach, or null: a role is not changed or stopped from below. */
  const refuseMember = (ctx: Context, rows: readonly Row[]): string | null => {
    for (const row of rows) {
      const verdict = mayGive(ctx, text(row.role));
      if (!verdict.ok && !verdict.unknown) return L.errorMemberAbove(text(row.name), verdict.role);
    }
    return null;
  };

  const invite: Action = {
    id: 'invite', label: L.actionInvite, icon: 'mail', tone: 'primary', on: 'module', access: 'team.invite', needs: ['create'], input: ['email', 'role'],
    async run(ctx): Promise<ActionResult> {
      const email = text(ctx.input.email).trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, message: L.errorEmail, fields: { email: L.errorEmail } };
      const role = text(ctx.input.role);
      const refusal = refuseRole(ctx, role);
      if (refusal) return { ok: false, message: refusal, fields: { role: refusal } };
      const same = await source.list({ search: email, size: 20 });
      if (same.rows.some((row) => text(row.email).toLowerCase() === email.toLowerCase())) return { ok: false, message: L.errorEmailTaken, fields: { email: L.errorEmailTaken } };
      const made = await source.create!({ name: nameFrom(email), email, role, lastSeen: null, state: 'invited' });
      return { ok: true, summary: L.summaryInvited(email, roleLabel(role)), href: `/${made.id}` };
    },
  };

  const changeRole: Action = {
    id: 'role', label: L.actionRole, icon: 'key', on: 'row', access: 'team.role', needs: ['update'], prefill: true, input: ['role'],
    async run(ctx): Promise<ActionResult> {
      const row = ctx.rows[0];
      if (!row) return { ok: false, message: L.errorSameRole };
      if (isYou(row, ctx)) return { ok: false, message: L.errorOwnRole };
      const above = refuseMember(ctx, [row]);
      if (above) return { ok: false, message: above };
      const to = text(ctx.input.role);
      if (to === text(row.role)) return { ok: false, message: L.errorSameRole, fields: { role: L.errorSameRole } };
      const refusal = refuseRole(ctx, to);
      if (refusal) return { ok: false, message: refusal, fields: { role: refusal } };
      await source.update!(row.id, { role: to }, row);
      return { ok: true, summary: L.summaryRole(text(row.name), roleLabel(text(row.role)), roleLabel(to)) };
    },
  };

  const deactivate: Action = {
    id: 'deactivate', label: L.actionDeactivate, icon: 'lock', tone: 'danger', on: 'rows', access: 'team.deactivate', needs: ['update'],
    when: { key: 'state', in: ['active', 'invited'] },
    confirm: { title: L.confirmDeactivateTitle, text: L.confirmDeactivateText },
    async run(ctx): Promise<ActionResult> {
      if (ctx.rows.some((row) => isYou(row, ctx))) return { ok: false, message: L.errorSelf };
      const above = refuseMember(ctx, ctx.rows);
      if (above) return { ok: false, message: above };
      await unchanged(source, ctx.rows);
      for (const row of ctx.rows) await source.update!(row.id, { state: 'deactivated' }, row);
      return { ok: true, summary: L.summaryDeactivated(names(ctx.rows)) };
    },
  };

  const reactivate: Action = {
    id: 'reactivate', label: L.actionReactivate, icon: 'undo', on: 'rows', access: 'team.deactivate', needs: ['update'],
    when: { key: 'state', in: ['deactivated'] },
    async run(ctx): Promise<ActionResult> {
      const above = refuseMember(ctx, ctx.rows);
      if (above) return { ok: false, message: above };
      await unchanged(source, ctx.rows);
      for (const row of ctx.rows) await source.update!(row.id, { state: row.lastSeen === null ? 'invited' : 'active' }, row);
      return { ok: true, summary: L.summaryReactivated(names(ctx.rows)) };
    },
  };

  return defineModule({
    id: 'team',
    title: L.title,
    icon: 'users',
    group: L.group,
    text: L.text,
    access: {
      read: 'team.read',
      permissions: [
        { id: 'team.read', label: L.permRead },
        { id: 'team.invite', label: L.permInvite },
        { id: 'team.role', label: L.permRole },
        { id: 'team.deactivate', label: L.permDeactivate },
      ],
    },
    resource: { one: L.one, many: L.many, fields, titleKey: 'name', searchKeys: ['name', 'email'], source },
    pages: [
      {
        view: 'list', path: '', title: L.listTitle, text: L.listText,
        columns: ['name', 'email', 'role', 'state', 'lastSeen'],
        sort: { key: 'name', dir: 'asc' },
        tabs: [
          { id: 'all', label: L.tabAll },
          { id: 'active', label: L.tabActive, where: { state: ['active'] } },
          { id: 'invited', label: L.tabInvited, where: { state: ['invited'] } },
          { id: 'deactivated', label: L.tabDeactivated, where: { state: ['deactivated'] } },
        ],
        empty: { title: L.emptyTitle, text: L.emptyText },
      },
      { view: 'record', path: '/:id', title: L.recordTitle, statusKey: 'state', sections: [{ title: L.sectionAccess, fields: ['email', 'role', 'lastSeen'] }] },
      { view: 'matrix', path: '/roles', title: L.rolesTitle, text: L.rolesText },
    ],
    actions: [invite, changeRole, deactivate, reactivate],
  });
}
