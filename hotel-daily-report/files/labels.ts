import type { ReportLabels } from './report';

/**
 * The report's words in English. A line format holds `{reservation}`, `{room}`, `{guests}` and `{amount}`; the
 * occupancy `{occupied}`, `{total}` and `{percent}`; `more` and each `guests` form `{n}`. Numbers, money, dates and
 * percentages are written by `Intl` in the report's language, never here.
 */
export const REPORT_LABELS: ReportLabels = {
  title: 'Morning report for {hotel}, {date}',
  sections: {
    handovers: 'Open handovers',
    'flagged-reviews': 'Flagged reviews',
    deadlines: 'Deadlines',
    arrivals: 'Arrivals today',
    departures: 'Departures today',
    occupancy: 'Occupancy tonight',
    reviews: 'Reply drafts to approve',
  },
  arrival: '{room}, {guests} ({reservation})',
  departure: '{room}, {guests} ({reservation})',
  balanceDue: '{room}, {guests} ({reservation}): {amount} due',
  occupancy: '{occupied} of {total} rooms occupied ({percent})',
  guests: { one: '{n} guest', other: '{n} guests' },
  reasons: {
    payment: 'Payment',
    'no-live-source': 'Prices or availability',
    'no-match': "Not in the hotel's facts",
    'answer-refused': 'Answer held back',
  },
  flags: {
    safety: 'Safety',
    health: 'Health',
    discrimination: 'Discrimination',
    'unscreened-language': 'Language not screened',
  },
  channels: { whatsapp: 'WhatsApp', web: 'web chat', email: 'email', phone: 'phone' },
  overdue: 'overdue',
  more: '+{n} more',
  quiet: 'Nothing needs you today.',
};
