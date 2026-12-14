import type { SettingsLabels } from './labels';

export const SETTINGS_LABELS_DE: SettingsLabels = {
  title: 'Einstellungen',
  group: 'Arbeitsbereich',
  text: 'Wie der Shop heißt, wie Bestellungen behandelt werden und wer was erfährt.',
  resourceOne: 'Einstellung',
  resourceMany: 'Einstellungen',
  permRead: 'Einstellungen ansehen',
  permEdit: 'Einstellungen ändern',

  pageTitle: 'Shop-Einstellungen',
  pageText: 'Änderungen gelten für neue Bestellungen und Nachrichten ab dem Moment des Speicherns.',

  sectionGeneral: 'Allgemein',
  sectionGeneralText: 'Wie der Shop gegenüber Kunden auftritt.',
  sectionOrders: 'Bestellungen',
  sectionOrdersText: 'Wie neue Bestellungen behandelt werden.',
  sectionNotifications: 'Benachrichtigungen',
  sectionNotificationsText: 'Welche Ereignisse Ihrem Team eine Nachricht senden.',

  fieldStoreName: 'Shop-Name',
  fieldContactEmail: 'Kontakt-E-Mail',
  fieldSupportPhone: 'Telefon des Kundendienstes',
  fieldCurrency: 'Währung',
  fieldLanguage: 'Sprache',
  fieldFreeShipping: 'Versandkostenfrei ab',
  fieldHoldUnpaid: 'Unbezahlte Bestellungen behalten für',
  fieldBackorders: 'Ausverkaufte Produkte weiter verkaufen',
  fieldNotifyOrder: 'Bei jeder neuen Bestellung benachrichtigen',
  fieldNotifyLow: 'Benachrichtigen, wenn ein Produkt knapp wird',
  fieldDigest: 'Zusammenfassung per E-Mail',
  fieldNotifyEmail: 'Nachrichten senden an',
  helpStoreName: 'Erscheint in der Kopfzeile des Shops und auf jeder Quittung.',
  helpFreeShipping: 'Bestellungen ab dieser Summe werden kostenlos versandt. Mit 0 berechnen Sie bei jeder Bestellung Versand.',
  helpHoldUnpaid: 'Nach dieser Zahl von Tagen wird eine unbezahlte Bestellung storniert.',
  helpBackorders: 'Kunden können Ausverkauftes bestellen und auf die nächste Lieferung warten.',
  helpNotifyEmail: 'Eine Adresse für alle Nachrichten. Nötig, solange eine Nachricht oder Zusammenfassung eingeschaltet ist.',
  unitDays: 'Tage',

  languageEnglish: 'Englisch',
  languageGerman: 'Deutsch',
  digestDaily: 'Jeden Tag',
  digestWeekly: 'Jeden Montag',
  digestOff: 'Nie',

  actionSave: 'Einstellungen speichern',

  errorEmail: 'Geben Sie eine E-Mail-Adresse wie name@example.com ein.',
  errorNotifyEmail: 'Geben Sie die Adresse für die Nachrichten ein oder schalten Sie die Nachrichten aus.',
  errorNothingChanged: 'Es wurde keine Einstellung geändert.',

  summarySaved: (changed) => `Einstellungen geändert: ${changed}`,
};
