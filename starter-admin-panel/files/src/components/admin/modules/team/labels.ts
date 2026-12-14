/** Every text the team module shows. Pass `labels` to `team()` to replace single ones; labels.de.ts is the German set. */
export type TeamLabels = {
  title: string;
  group: string;
  text: string;

  permRead: string;
  permInvite: string;
  permRole: string;
  permDeactivate: string;

  one: string;
  many: string;

  fieldName: string;
  fieldEmail: string;
  fieldRole: string;
  fieldLastSeen: string;
  fieldState: string;

  roleOwner: string;
  roleManager: string;
  roleSupport: string;
  roleViewer: string;
  stateActive: string;
  stateInvited: string;
  stateDeactivated: string;

  listTitle: string;
  listText: string;
  tabAll: string;
  tabActive: string;
  tabInvited: string;
  tabDeactivated: string;
  emptyTitle: string;
  emptyText: string;
  recordTitle: string;
  sectionAccess: string;
  rolesTitle: string;
  rolesText: string;

  actionInvite: string;
  actionRole: string;
  actionDeactivate: string;
  actionReactivate: string;
  confirmDeactivateTitle: string;
  confirmDeactivateText: string;

  errorEmail: string;
  errorEmailTaken: string;
  errorSameRole: string;
  errorSelf: string;
  errorOwnRole: string;
  errorRoleUnknown: string;
  errorRoleAbove: (role: string, permission: string) => string;
  errorMemberAbove: (name: string, role: string) => string;
  everyPermission: string;

  summaryInvited: (email: string, role: string) => string;
  summaryRole: (name: string, from: string, to: string) => string;
  summaryDeactivated: (names: string) => string;
  summaryReactivated: (names: string) => string;
};

export const TEAM_LABELS: TeamLabels = {
  title: 'Team',
  group: 'Workspace',
  text: 'Who is on the team, and which role each person holds.',

  permRead: 'View team members',
  permInvite: 'Invite members',
  permRole: 'Change roles',
  permDeactivate: 'Deactivate and reactivate members',

  one: 'member',
  many: 'members',

  fieldName: 'Name',
  fieldEmail: 'Email',
  fieldRole: 'Role',
  fieldLastSeen: 'Last seen',
  fieldState: 'State',

  roleOwner: 'Owner',
  roleManager: 'Manager',
  roleSupport: 'Support',
  roleViewer: 'Viewer',
  stateActive: 'Active',
  stateInvited: 'Invited',
  stateDeactivated: 'Deactivated',

  listTitle: 'Team members',
  listText: 'Everyone on the team and the role they hold. The role decides what the admin shows and allows them.',
  tabAll: 'All',
  tabActive: 'Active',
  tabInvited: 'Invited',
  tabDeactivated: 'Deactivated',
  emptyTitle: 'No members here',
  emptyText: 'Members appear here once you invite them. Deactivated members stay on their own tab and can be reactivated.',
  recordTitle: 'Member',
  sectionAccess: 'Access',
  rolesTitle: 'Roles and permissions',
  rolesText: 'Which role may do what. Roles are set where the admin is started; here you only read them.',

  actionInvite: 'Invite member',
  actionRole: 'Change role',
  actionDeactivate: 'Deactivate',
  actionReactivate: 'Reactivate',
  confirmDeactivateTitle: 'Deactivate this member?',
  confirmDeactivateText: 'The member is marked as deactivated in this list. Whether that ends their access depends on how your sign-in reads the list. Their past changes stay in the audit trail.',

  errorEmail: 'Enter an email address like name@example.com.',
  errorEmailTaken: 'Someone with this email address is already on the team.',
  errorSameRole: 'This is already their role.',
  errorSelf: 'You cannot deactivate your own account. Ask another owner to do it.',
  errorOwnRole: 'You cannot change your own role. Ask another owner to do it.',
  errorRoleUnknown: 'This admin does not know that role, so it cannot be given.',
  errorRoleAbove: (role, permission) => `You cannot give the role ${role}: it includes "${permission}", which you do not have yourself.`,
  errorMemberAbove: (name, role) => `${name} has the role ${role}, which holds more than yours. Ask someone with that role to do it.`,
  everyPermission: 'every permission',

  summaryInvited: (email, role) => `Invited ${email} as ${role}`,
  summaryRole: (name, from, to) => `Changed the role of ${name} from ${from} to ${to}`,
  summaryDeactivated: (names) => `Deactivated ${names}`,
  summaryReactivated: (names) => `Reactivated ${names}`,
};
