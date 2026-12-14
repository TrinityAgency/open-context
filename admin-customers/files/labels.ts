/** Every text the customers module shows. Pass `labels` to `customers()` to replace single ones; labels.de.ts is the German set. */
export type CustomersLabels = {
  title: string;
  group: string;
  text: string;

  permRead: string;
  permCreate: string;
  permEdit: string;
  permArchive: string;

  one: string;
  many: string;

  fieldName: string;
  fieldEmail: string;
  fieldKind: string;
  fieldSince: string;
  fieldOrders: string;
  fieldLifetime: string;
  fieldStatus: string;
  fieldTags: string;
  fieldNotes: string;
  notesHelp: string;

  kindPerson: string;
  kindFirm: string;
  statusActive: string;
  statusArchived: string;
  tagVip: string;
  tagOffice: string;
  tagGift: string;
  tagNewsletter: string;

  listTitle: string;
  listText: string;
  tabActive: string;
  tabPeople: string;
  tabFirms: string;
  tabArchived: string;
  emptyTitle: string;
  emptyText: string;
  recordTitle: string;
  sectionContact: string;
  sectionNotes: string;

  actionCreate: string;
  actionEdit: string;
  actionArchive: string;
  actionRestore: string;
  confirmArchiveTitle: string;
  confirmArchiveText: string;

  errorEmail: string;
  errorEmailTaken: string;
  errorNothingChanged: string;
  and: string;

  summaryCreated: (name: string) => string;
  /** `what` is the changed fields, written as a list: "name, tags and notes". */
  summaryEdited: (what: string, name: string) => string;
  summaryArchived: (names: string) => string;
  summaryRestored: (names: string) => string;

  widgetNew: string;
  widgetTop: string;
  compareLabel: string;
  topNote: (orders: number) => string;
};

export const CUSTOMERS_LABELS: CustomersLabels = {
  title: 'Customers',
  group: 'Sales',
  text: 'The people and firms that buy from you, with what they have ordered over time.',

  permRead: 'View customers',
  permCreate: 'Add customers',
  permEdit: 'Edit customers',
  permArchive: 'Archive and restore customers',

  one: 'customer',
  many: 'customers',

  fieldName: 'Name',
  fieldEmail: 'Email',
  fieldKind: 'Kind',
  fieldSince: 'Customer since',
  fieldOrders: 'Orders',
  fieldLifetime: 'Lifetime value',
  fieldStatus: 'Status',
  fieldTags: 'Tags',
  fieldNotes: 'Notes',
  notesHelp: 'Only your team sees notes. They are never sent to the customer.',

  kindPerson: 'Person',
  kindFirm: 'Firm',
  statusActive: 'Active',
  statusArchived: 'Archived',
  tagVip: 'VIP',
  tagOffice: 'Office buyer',
  tagGift: 'Gift buyer',
  tagNewsletter: 'Newsletter',

  listTitle: 'Customers',
  listText: 'Everyone who has bought from you. Open a customer to see their details and edit them.',
  tabActive: 'Active',
  tabPeople: 'People',
  tabFirms: 'Firms',
  tabArchived: 'Archived',
  emptyTitle: 'No customers here',
  emptyText: 'Customers appear here when they place a first order or when you add them. Archived customers wait on the Archived tab.',
  recordTitle: 'Customer',
  sectionContact: 'Contact',
  sectionNotes: 'Notes',

  actionCreate: 'Add customer',
  actionEdit: 'Edit customer',
  actionArchive: 'Archive',
  actionRestore: 'Restore',
  confirmArchiveTitle: 'Archive this customer?',
  confirmArchiveText: 'Archived customers leave the active list and the search. Their orders stay as they are. You can restore them at any time.',

  errorEmail: 'Enter an email address like name@example.com.',
  errorEmailTaken: 'Another customer already uses this email address.',
  errorNothingChanged: 'Nothing was changed.',
  and: 'and',

  summaryCreated: (name) => `Added customer ${name}`,
  summaryEdited: (what, name) => `Changed the ${what.toLowerCase()} of ${name}`,
  summaryArchived: (names) => `Archived ${names}`,
  summaryRestored: (names) => `Restored ${names}`,

  widgetNew: 'New customers',
  widgetTop: 'Top customers',
  compareLabel: 'against the previous period',
  topNote: (orders) => `${orders} orders`,
};
