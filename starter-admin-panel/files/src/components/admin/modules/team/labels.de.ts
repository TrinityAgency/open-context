import type { TeamLabels } from './labels';

export const TEAM_LABELS_DE: TeamLabels = {
  title: 'Team',
  group: 'Arbeitsbereich',
  text: 'Wer zum Team gehört und welche Rolle jede Person hat.',

  permRead: 'Teammitglieder ansehen',
  permInvite: 'Mitglieder einladen',
  permRole: 'Rollen ändern',
  permDeactivate: 'Mitglieder deaktivieren und reaktivieren',

  one: 'Mitglied',
  many: 'Mitglieder',

  fieldName: 'Name',
  fieldEmail: 'E-Mail',
  fieldRole: 'Rolle',
  fieldLastSeen: 'Zuletzt gesehen',
  fieldState: 'Zustand',

  roleOwner: 'Inhaber',
  roleManager: 'Leitung',
  roleSupport: 'Kundendienst',
  roleViewer: 'Leser',
  stateActive: 'Aktiv',
  stateInvited: 'Eingeladen',
  stateDeactivated: 'Deaktiviert',

  listTitle: 'Teammitglieder',
  listText: 'Alle im Team mit ihrer Rolle. Die Rolle bestimmt, was die Verwaltung ihnen zeigt und erlaubt.',
  tabAll: 'Alle',
  tabActive: 'Aktiv',
  tabInvited: 'Eingeladen',
  tabDeactivated: 'Deaktiviert',
  emptyTitle: 'Keine Mitglieder',
  emptyText: 'Mitglieder erscheinen hier, sobald Sie sie einladen. Deaktivierte Mitglieder stehen in einem eigenen Reiter und lassen sich reaktivieren.',
  recordTitle: 'Mitglied',
  sectionAccess: 'Zugang',
  rolesTitle: 'Rollen und Berechtigungen',
  rolesText: 'Welche Rolle was tun darf. Rollen werden dort festgelegt, wo die Verwaltung gestartet wird; hier lesen Sie sie nur.',

  actionInvite: 'Mitglied einladen',
  actionRole: 'Rolle ändern',
  actionDeactivate: 'Deaktivieren',
  actionReactivate: 'Reaktivieren',
  confirmDeactivateTitle: 'Dieses Mitglied deaktivieren?',
  confirmDeactivateText: 'Das Mitglied wird in dieser Liste als deaktiviert markiert. Ob damit sein Zugang endet, hängt davon ab, wie Ihre Anmeldung die Liste liest. Frühere Änderungen bleiben im Änderungsprotokoll.',

  errorEmail: 'Geben Sie eine E-Mail-Adresse wie name@example.com ein.',
  errorEmailTaken: 'Jemand mit dieser E-Mail-Adresse gehört bereits zum Team.',
  errorSameRole: 'Das ist bereits ihre Rolle.',
  errorSelf: 'Sie können Ihr eigenes Konto nicht deaktivieren. Bitten Sie einen anderen Inhaber darum.',
  errorOwnRole: 'Sie können Ihre eigene Rolle nicht ändern. Bitten Sie einen anderen Inhaber darum.',
  errorRoleUnknown: 'Diese Verwaltung kennt die Rolle nicht, sie lässt sich daher nicht vergeben.',
  errorRoleAbove: (role, permission) => `Sie können die Rolle ${role} nicht vergeben: Sie enthält „${permission}“, was Sie selbst nicht haben.`,
  errorMemberAbove: (name, role) => `${name} hat die Rolle ${role}, und die darf mehr als Ihre. Bitten Sie jemanden mit dieser Rolle darum.`,
  everyPermission: 'alle Berechtigungen',

  summaryInvited: (email, role) => `${email} als ${role} eingeladen`,
  summaryRole: (name, from, to) => `Rolle von ${name} von ${from} auf ${to} geändert`,
  summaryDeactivated: (names) => `${names} deaktiviert`,
  summaryReactivated: (names) => `${names} reaktiviert`,
};
