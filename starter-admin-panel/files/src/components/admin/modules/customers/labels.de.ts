import type { CustomersLabels } from './labels';

export const CUSTOMERS_LABELS_DE: CustomersLabels = {
  title: 'Kunden',
  group: 'Verkauf',
  text: 'Die Personen und Firmen, die bei Ihnen kaufen, mit allem, was sie im Lauf der Zeit bestellt haben.',

  permRead: 'Kunden ansehen',
  permCreate: 'Kunden hinzufügen',
  permEdit: 'Kunden bearbeiten',
  permArchive: 'Kunden archivieren und wiederherstellen',

  one: 'Kunde',
  many: 'Kunden',

  fieldName: 'Name',
  fieldEmail: 'E-Mail',
  fieldKind: 'Art',
  fieldSince: 'Kunde seit',
  fieldOrders: 'Bestellungen',
  fieldLifetime: 'Gesamtumsatz',
  fieldStatus: 'Status',
  fieldTags: 'Schlagwörter',
  fieldNotes: 'Notizen',
  notesHelp: 'Nur Ihr Team sieht Notizen. Sie werden nie an den Kunden gesendet.',

  kindPerson: 'Person',
  kindFirm: 'Firma',
  statusActive: 'Aktiv',
  statusArchived: 'Archiviert',
  tagVip: 'VIP',
  tagOffice: 'Bürokunde',
  tagGift: 'Geschenkkäufer',
  tagNewsletter: 'Newsletter',

  listTitle: 'Kunden',
  listText: 'Alle, die bei Ihnen gekauft haben. Öffnen Sie einen Kunden, um die Angaben zu sehen und zu ändern.',
  tabActive: 'Aktiv',
  tabPeople: 'Personen',
  tabFirms: 'Firmen',
  tabArchived: 'Archiviert',
  emptyTitle: 'Keine Kunden',
  emptyText: 'Kunden erscheinen hier, sobald sie zum ersten Mal bestellen oder Sie sie hinzufügen. Archivierte Kunden finden Sie im Reiter Archiviert.',
  recordTitle: 'Kunde',
  sectionContact: 'Kontakt',
  sectionNotes: 'Notizen',

  actionCreate: 'Kunde hinzufügen',
  actionEdit: 'Kunde bearbeiten',
  actionArchive: 'Archivieren',
  actionRestore: 'Wiederherstellen',
  confirmArchiveTitle: 'Diesen Kunden archivieren?',
  confirmArchiveText: 'Archivierte Kunden verschwinden aus der aktiven Liste und der Suche. Ihre Bestellungen bleiben unverändert. Sie können sie jederzeit wiederherstellen.',

  errorEmail: 'Geben Sie eine E-Mail-Adresse wie name@example.com ein.',
  errorEmailTaken: 'Ein anderer Kunde verwendet diese E-Mail-Adresse bereits.',
  errorNothingChanged: 'Es wurde nichts geändert.',
  and: 'und',

  summaryCreated: (name) => `Kunde ${name} hinzugefügt`,
  summaryEdited: (what, name) => `${what} von ${name} geändert`,
  summaryArchived: (names) => `${names} archiviert`,
  summaryRestored: (names) => `${names} wiederhergestellt`,

  widgetNew: 'Neue Kunden',
  widgetTop: 'Beste Kunden',
  compareLabel: 'gegenüber dem Vorzeitraum',
  topNote: (orders) => `${orders} Bestellungen`,
};
