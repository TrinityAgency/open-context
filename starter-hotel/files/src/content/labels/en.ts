// English: the parts' own sets as they ship, and the site's own strings.
import { ERROR_LABELS } from '../../app/_page-404-error/labels';
import { CONTACT_LABELS } from '../../app/_page-contact/labels';
import { ACCESSIBILITY_LABELS } from '../../app/_page-legal-accessibility/labels';
import { IMPRINT_LABELS } from '../../app/_page-legal-imprint/labels';
import { PRIVACY_LABELS } from '../../app/_page-legal-privacy/labels';
import { ROOMS_LABELS } from '../../app/_page-rooms/labels';
import { BREADCRUMBS_LABELS } from '../../components/component-breadcrumbs/labels';
import { GALLERY_LABELS } from '../../components/section-gallery/labels';
import { LOCATION_LABELS } from '../../components/section-location/labels';
import { STAY_SEARCH_LABELS } from '../../components/section-stay-search/labels';
import { CALL_LABELS } from '../../components/site-call-button/labels';
import { SITE_FOOTER_LABELS } from '../../components/site-footer/labels';
import { SITE_HEADER_LABELS } from '../../components/site-header/labels';
import { CONSENT_LABELS } from '../../modules/site-cookie-consent/labels';
import type { SiteLabels } from './index';

export const EN: SiteLabels = {
  header: SITE_HEADER_LABELS,
  footer: SITE_FOOTER_LABELS,
  consent: CONSENT_LABELS,
  call: CALL_LABELS,
  breadcrumbs: BREADCRUMBS_LABELS,
  gallery: GALLERY_LABELS,
  location: LOCATION_LABELS,
  staySearch: STAY_SEARCH_LABELS,
  rooms: ROOMS_LABELS,
  contact: CONTACT_LABELS,
  imprint: IMPRINT_LABELS,
  privacy: PRIVACY_LABELS,
  accessibility: ACCESSIBILITY_LABELS,
  error: ERROR_LABELS,
  site: {
    languageName: 'English',
    nav: {
      home: 'Home',
      rooms: 'Rooms',
      gallery: 'Gallery',
      gettingHere: 'Getting here',
      houseRules: 'House rules',
      faq: 'Questions',
      contact: 'Contact',
    },
    allRooms: 'All rooms',
    book: 'Book',
    enquire: 'Enquire',
    legal: { imprint: 'Imprint', privacy: 'Privacy', accessibility: 'Accessibility' },
    footer: { stay: 'Your stay', visit: 'Visit us' },
    notFound: {
      title: 'Page not found',
      text: 'The page you are looking for does not exist or has moved.',
      linksLabel: 'Where to go next',
    },
    error: {
      title: 'Something went wrong',
      text: 'This page could not be shown. Try again, or go back to the home page.',
      home: 'Back to the home page',
    },
    call: { title: 'Questions about your stay?', phone: 'Call us', whatsapp: 'Write on WhatsApp' },
    beds: {
      single: 'Single bed',
      double: 'Double bed',
      queen: 'Queen bed',
      king: 'King bed',
      twin: 'Twin beds',
      'sofa-bed': 'Sofa bed',
      bunk: 'Bunk bed',
      cot: 'Cot',
    },
    mealPlans: {
      'room-only': 'Room only',
      breakfast: 'Breakfast',
      'half-board': 'Half board',
      'full-board': 'Full board',
      'all-inclusive': 'All inclusive',
    },
    houseRules: {
      arrival: 'Arrival and departure',
      checkIn: 'Check-in',
      checkOut: 'Check-out',
      from: 'from {time}',
      fromUntil: '{from} to {until}',
      until: 'until {time}',
      stay: 'During your stay',
      cancellation: 'Cancellation',
      children: 'Children',
      pets: 'Pets',
      smoking: 'Smoking',
      payment: 'Payment',
      deposit: 'Deposit',
      meals: 'Meals',
      more: 'Good to know',
    },
  },
};
