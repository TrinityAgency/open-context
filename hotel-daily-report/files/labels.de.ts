import type { ReportLabels } from './report';

/** The report's words in German, with the same keys and placeholders as `REPORT_LABELS`. */
export const REPORT_LABELS_DE: ReportLabels = {
  title: 'Morgenbericht für {hotel}, {date}',
  sections: {
    handovers: 'Offene Übergaben',
    'flagged-reviews': 'Markierte Bewertungen',
    deadlines: 'Fristen',
    arrivals: 'Anreisen heute',
    departures: 'Abreisen heute',
    occupancy: 'Belegung heute Nacht',
    reviews: 'Antwortentwürfe zur Freigabe',
  },
  arrival: '{room}, {guests} ({reservation})',
  departure: '{room}, {guests} ({reservation})',
  balanceDue: '{room}, {guests} ({reservation}): {amount} offen',
  occupancy: '{occupied} von {total} Zimmern belegt ({percent})',
  guests: { one: '{n} Gast', other: '{n} Gäste' },
  reasons: {
    payment: 'Zahlung',
    'no-live-source': 'Preise oder Verfügbarkeit',
    'no-match': 'Nicht in den Fakten des Hotels',
    'answer-refused': 'Antwort zurückgehalten',
  },
  flags: {
    safety: 'Sicherheit',
    health: 'Gesundheit',
    discrimination: 'Diskriminierung',
    'unscreened-language': 'Sprache nicht geprüft',
  },
  channels: { whatsapp: 'WhatsApp', web: 'Web-Chat', email: 'E-Mail', phone: 'Telefon' },
  overdue: 'überfällig',
  more: '+{n} weitere',
  quiet: 'Heute wartet nichts auf Sie.',
};
