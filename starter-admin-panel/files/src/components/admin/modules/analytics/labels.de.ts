import type { AnalyticsLabels } from './labels';

export const ANALYTICS_LABELS_DE: AnalyticsLabels = {
  title: 'Auswertung',
  group: 'Einblick',
  text: 'Besuche, Bestellungen und Umsatz im Zeitverlauf, und woher sie kommen.',
  permRead: 'Auswertung ansehen',

  pageTitle: 'Auswertung',
  pageText: 'Jede Zahl folgt dem gewählten Zeitraum. Veränderungen werden mit dem Zeitraum davor verglichen.',

  panelSessions: 'Sitzungen',
  panelRevenue: 'Umsatz',
  panelGoal: 'Umsatzziel',
  panelTraffic: 'Sitzungen im Zeitverlauf',
  panelFunnel: 'Vom Besuch zur Bestellung',
  panelOrdersByChannel: 'Bestellungen nach Kanal',
  panelOrders: 'Bestellungen',
  panelConversion: 'Konversionsrate',
  panelPerOrder: 'Umsatz je Bestellung',
  panelHeat: 'Wann Besucher kommen',
  panelSplit: 'Sitzungen nach Kanal',
  panelProducts: 'Umsatz nach Produkt',

  comparePrevious: 'gegenüber dem Vorzeitraum',
  seriesThis: 'Dieser Zeitraum',
  seriesPrevious: 'Vorzeitraum',
  seriesPerOrder: 'Umsatz je Bestellung',
  goalNote: (left) => `Noch ${left} bis zum Ziel`,
  goalReached: 'Ziel erreicht',
  everythingElse: 'Alles andere',

  channelSearch: 'Suche',
  channelDirect: 'Direkt',
  channelSocial: 'Soziale Medien',
  channelEmail: 'E-Mail',

  stepVisits: 'Besuche',
  stepViews: 'Produktansichten',
  stepCarts: 'In den Warenkorb gelegt',
  stepCheckout: 'Kasse erreicht',
  stepOrders: 'Bestellungen',
};
