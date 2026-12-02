// German: the parts' own German sets as they ship, and the site's own strings.
import { ERROR_LABELS_DE } from '../../app/_page-404-error/labels.de';
import { CONTACT_LABELS_DE } from '../../app/_page-contact/labels.de';
import { ACCESSIBILITY_LABELS_DE } from '../../app/_page-legal-accessibility/labels.de';
import { IMPRINT_LABELS_DE } from '../../app/_page-legal-imprint/labels.de';
import { PRIVACY_LABELS_DE } from '../../app/_page-legal-privacy/labels.de';
import { ROOMS_LABELS_DE } from '../../app/_page-rooms/labels.de';
import { BREADCRUMBS_LABELS_DE } from '../../components/component-breadcrumbs/labels.de';
import { GALLERY_LABELS_DE } from '../../components/section-gallery/labels.de';
import { LOCATION_LABELS_DE } from '../../components/section-location/labels.de';
import { STAY_SEARCH_LABELS_DE } from '../../components/section-stay-search/labels.de';
import { CALL_LABELS_DE } from '../../components/site-call-button/labels.de';
import { SITE_FOOTER_LABELS_DE } from '../../components/site-footer/labels.de';
import { SITE_HEADER_LABELS } from '../../components/site-header/labels';
import { SITE_HEADER_LABELS_DE } from '../../components/site-header/labels.de';
import { CONSENT_LABELS_DE } from '../../modules/site-cookie-consent/labels.de';
import type { SiteLabels } from './index';

export const DE: SiteLabels = {
  // The header's German set types `language` as optional (it came in 2.1.0); it has it, so the English one under it
  // is never read.
  header: { ...SITE_HEADER_LABELS, ...SITE_HEADER_LABELS_DE },
  footer: SITE_FOOTER_LABELS_DE,
  consent: CONSENT_LABELS_DE,
  call: CALL_LABELS_DE,
  breadcrumbs: BREADCRUMBS_LABELS_DE,
  gallery: GALLERY_LABELS_DE,
  location: LOCATION_LABELS_DE,
  staySearch: STAY_SEARCH_LABELS_DE,
  rooms: ROOMS_LABELS_DE,
  contact: CONTACT_LABELS_DE,
  imprint: IMPRINT_LABELS_DE,
  privacy: PRIVACY_LABELS_DE,
  accessibility: ACCESSIBILITY_LABELS_DE,
  error: ERROR_LABELS_DE,
  site: {
    languageName: 'Deutsch',
    nav: {
      home: 'Startseite',
      rooms: 'Zimmer',
      gallery: 'Galerie',
      gettingHere: 'Anreise',
      houseRules: 'Hausregeln',
      faq: 'Fragen',
      contact: 'Kontakt',
    },
    allRooms: 'Alle Zimmer',
    book: 'Buchen',
    enquire: 'Anfragen',
    legal: { imprint: 'Impressum', privacy: 'Datenschutz', accessibility: 'Barrierefreiheit' },
    footer: { stay: 'Ihr Aufenthalt', visit: 'Besuch' },
    notFound: {
      title: 'Seite nicht gefunden',
      text: 'Die gesuchte Seite gibt es nicht, oder sie ist umgezogen.',
      linksLabel: 'Weiter geht es hier',
    },
    error: {
      title: 'Etwas ist schiefgelaufen',
      text: 'Diese Seite konnte nicht angezeigt werden. Versuchen Sie es erneut, oder gehen Sie zur Startseite.',
      home: 'Zur Startseite',
    },
    call: { title: 'Fragen zu Ihrem Aufenthalt?', phone: 'Rufen Sie uns an', whatsapp: 'Auf WhatsApp schreiben' },
    beds: {
      single: 'Einzelbett',
      double: 'Doppelbett',
      queen: 'Queensize-Bett',
      king: 'Kingsize-Bett',
      twin: 'Zwei Einzelbetten',
      'sofa-bed': 'Schlafsofa',
      bunk: 'Etagenbett',
      cot: 'Kinderbett',
    },
    mealPlans: {
      'room-only': 'Ohne Verpflegung',
      breakfast: 'Frühstück',
      'half-board': 'Halbpension',
      'full-board': 'Vollpension',
      'all-inclusive': 'All inclusive',
    },
    houseRules: {
      arrival: 'Anreise und Abreise',
      checkIn: 'Check-in',
      checkOut: 'Check-out',
      from: 'ab {time} Uhr',
      fromUntil: 'von {from} bis {until} Uhr',
      until: 'bis {time} Uhr',
      stay: 'Während Ihres Aufenthalts',
      cancellation: 'Stornierung',
      children: 'Kinder',
      pets: 'Haustiere',
      smoking: 'Rauchen',
      payment: 'Bezahlung',
      deposit: 'Anzahlung',
      meals: 'Verpflegung',
      more: 'Gut zu wissen',
    },
  },
};
