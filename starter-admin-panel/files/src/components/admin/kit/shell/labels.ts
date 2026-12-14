/**
 * Words in braces are filled in by the kit: {count}, {things} ("orders"), {act} ("Refund") or {verb}, the same word as
 * it stands inside a sentence ("refund"), and {name}.
 */
export type ShellLabels = {
  shellSkip: string;
  shellNav: string;
  shellMenu: string;
  shellMenuClose: string;
  shellCollapse: string;
  shellExpand: string;
  shellCrumbs: string;
  shellPages: string;
  shellAccount: string;
  shellSignOut: string;
  shellMoreFor: string;
  shellClose: string;
  shellLoading: string;
  shellMissingText: string;
  shellMissingHome: string;
  shellFailedText: string;
  shellRetry: string;
  shellMessages: string;
  /** As it is printed on the keyboards of this language. */
  shellKeyCtrl: string;
  shellKeys: string;

  themeLabel: string;
  themeSystem: string;
  themeLight: string;
  themeDark: string;
  themeDensity: string;
  themeComfortable: string;
  themeCompact: string;

  paletteOpen: string;
  paletteTitle: string;
  palettePlaceholder: string;
  paletteResults: string;
  paletteRecent: string;
  paletteLook: string;
  paletteThemeTo: string;
  paletteDensityTo: string;
  paletteSearching: string;
  paletteNone: string;
  paletteNoneText: string;
  paletteFailed: string;
  paletteCountOne: string;
  paletteCountMany: string;
  paletteKeyMove: string;
  paletteKeyOpen: string;
  paletteKeyEscape: string;

  deskCancel: string;
  deskActOn: string;
  deskActOnLong: string;
  deskActAsk: string;
  deskAndMore: string;
  deskSaveChanges: string;
  deskLoadCurrent: string;
  deskLoaded: string;
  deskKept: string;
  deskNoLonger: string;
  deskLeaveAsk: string;
  deskLeaveKeep: string;
  deskLeaveDrop: string;
  deskOpen: string;

  fieldOptional: string;
  fieldChoose: string;
  fieldNone: string;
  fieldTagsHelp: string;
  fieldOn: string;
  fieldOff: string;
  fieldFigure: string;

  formReadOnly: string;
  formChangeOne: string;
  formChangeMany: string;
  formDiscard: string;

  matrixTable: string;
  matrixPermission: string;
  matrixYes: string;
  matrixNo: string;
  matrixYours: string;
  matrixAll: string;
  matrixEmptyTitle: string;
  matrixEmptyText: string;
};

export const SHELL_LABELS: ShellLabels = {
  shellSkip: 'Skip to the page',
  shellNav: 'Admin',
  shellMenu: 'Open the menu',
  shellMenuClose: 'Close the menu',
  shellCollapse: 'Collapse',
  shellExpand: 'Expand the navigation',
  shellCrumbs: 'Where you are',
  shellPages: 'Pages of {name}',
  shellAccount: 'Account of {name}',
  shellSignOut: 'Sign out',
  shellMoreFor: 'More actions for {name}',
  shellClose: 'Close',
  shellLoading: 'Loading the admin',
  shellMissingText: 'The address may be mistyped, the record may be gone, or your role may not include it.',
  shellMissingHome: 'Go to the start',
  shellFailedText: 'Your data is untouched. If it stays like this, tell the person who looks after this admin.',
  shellRetry: 'Try again',
  shellMessages: 'Messages',
  shellKeyCtrl: 'Ctrl',
  shellKeys: 'Single-key shortcuts',

  themeLabel: 'Theme',
  themeSystem: 'System',
  themeLight: 'Light',
  themeDark: 'Dark',
  themeDensity: 'Rows',
  themeComfortable: 'Roomy',
  themeCompact: 'Compact',

  paletteOpen: 'Search',
  paletteTitle: 'Search and commands',
  palettePlaceholder: 'Search pages, actions and records',
  paletteResults: 'Results',
  paletteRecent: 'Recent',
  paletteLook: 'Look',
  paletteThemeTo: 'Theme: {name}',
  paletteDensityTo: 'Rows: {name}',
  paletteSearching: 'Searching records',
  paletteNone: 'Nothing matches “{name}”',
  paletteNoneText: 'Try fewer letters, a name or a number.',
  paletteFailed: 'Records could not be searched just now. Pages and actions still work.',
  paletteCountOne: '1 result',
  paletteCountMany: '{count} results',
  paletteKeyMove: 'to move',
  paletteKeyOpen: 'to open',
  paletteKeyEscape: 'Esc',

  deskCancel: 'Cancel',
  deskActOn: '{act} {count} {things}',
  deskActOnLong: '{act} ({count} {things})',
  deskActAsk: '{act}?',
  deskAndMore: 'and {count} more',
  deskSaveChanges: 'Save changes',
  deskLoadCurrent: 'Load the current values',
  deskLoaded: 'The page is up to date again.',
  deskKept: 'What you typed is kept: {name}.',
  deskNoLonger: 'The record has left this page, or it no longer allows this.',
  deskLeaveAsk: 'Leave without saving what you typed?',
  deskLeaveKeep: 'Keep editing',
  deskLeaveDrop: 'Leave',
  deskOpen: 'Open',

  fieldOptional: 'optional',
  fieldChoose: 'Choose one',
  fieldNone: 'None',
  fieldTagsHelp: 'Separate them with commas.',
  fieldOn: 'On',
  fieldOff: 'Off',
  fieldFigure: 'This cannot be read as a number. Write it like {name}.',

  formReadOnly: 'You can look at these settings, not change them.',
  formChangeOne: '1 change: {name}',
  formChangeMany: '{count} changes: {name}',
  formDiscard: 'Discard',

  matrixTable: 'What each role may do',
  matrixPermission: 'Permission',
  matrixYes: 'Yes',
  matrixNo: 'No',
  matrixYours: 'your role',
  matrixAll: 'everything',
  matrixEmptyTitle: 'No permissions yet',
  matrixEmptyText: 'Each module you add brings its own permissions; they appear here.',
};
