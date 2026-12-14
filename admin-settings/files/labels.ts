/** Every text the settings module shows. Pass `labels` to `settings()` to replace single ones; labels.de.ts is the German set. */
export type SettingsLabels = {
  title: string;
  group: string;
  text: string;
  resourceOne: string;
  resourceMany: string;
  permRead: string;
  permEdit: string;

  pageTitle: string;
  pageText: string;

  sectionGeneral: string;
  sectionGeneralText: string;
  sectionOrders: string;
  sectionOrdersText: string;
  sectionNotifications: string;
  sectionNotificationsText: string;

  fieldStoreName: string;
  fieldContactEmail: string;
  fieldSupportPhone: string;
  fieldCurrency: string;
  fieldLanguage: string;
  fieldFreeShipping: string;
  fieldHoldUnpaid: string;
  fieldBackorders: string;
  fieldNotifyOrder: string;
  fieldNotifyLow: string;
  fieldDigest: string;
  fieldNotifyEmail: string;
  helpStoreName: string;
  helpFreeShipping: string;
  helpHoldUnpaid: string;
  helpBackorders: string;
  helpNotifyEmail: string;
  unitDays: string;

  languageEnglish: string;
  languageGerman: string;
  digestDaily: string;
  digestWeekly: string;
  digestOff: string;

  actionSave: string;

  errorEmail: string;
  errorNotifyEmail: string;
  errorNothingChanged: string;

  summarySaved: (changed: string) => string;
};

export const SETTINGS_LABELS: SettingsLabels = {
  title: 'Settings',
  group: 'Workspace',
  text: 'How the shop is named, how orders are handled and who is told what.',
  resourceOne: 'setting',
  resourceMany: 'settings',
  permRead: 'View settings',
  permEdit: 'Change settings',

  pageTitle: 'Shop settings',
  pageText: 'Changes apply to new orders and messages from the moment you save.',

  sectionGeneral: 'General',
  sectionGeneralText: 'How the shop appears to customers.',
  sectionOrders: 'Orders',
  sectionOrdersText: 'How new orders are handled.',
  sectionNotifications: 'Notifications',
  sectionNotificationsText: 'Which events send a message to your team.',

  fieldStoreName: 'Shop name',
  fieldContactEmail: 'Contact email',
  fieldSupportPhone: 'Support phone',
  fieldCurrency: 'Currency',
  fieldLanguage: 'Language',
  fieldFreeShipping: 'Free shipping from',
  fieldHoldUnpaid: 'Keep unpaid orders for',
  fieldBackorders: 'Sell products that are out of stock',
  fieldNotifyOrder: 'Tell me about every new order',
  fieldNotifyLow: 'Tell me when a product runs low',
  fieldDigest: 'Summary email',
  fieldNotifyEmail: 'Send messages to',
  helpStoreName: 'Shown in the header of the shop and on every receipt.',
  helpFreeShipping: 'Orders at or above this total ship free. Enter 0 to charge shipping on every order.',
  helpHoldUnpaid: 'After this many days an unpaid order is cancelled.',
  helpBackorders: 'Customers can order what is out of stock and wait for the next delivery.',
  helpNotifyEmail: 'One address for all messages. Needed while any message or summary is switched on.',
  unitDays: 'days',

  languageEnglish: 'English',
  languageGerman: 'German',
  digestDaily: 'Every day',
  digestWeekly: 'Every Monday',
  digestOff: 'Never',

  actionSave: 'Save settings',

  errorEmail: 'Enter an email address like name@example.com.',
  errorNotifyEmail: 'Enter the address the messages should go to, or switch the messages off.',
  errorNothingChanged: 'No setting was changed.',

  summarySaved: (changed) => `Changed settings: ${changed.toLowerCase()}`,
};
