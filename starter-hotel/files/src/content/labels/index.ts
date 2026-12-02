// The site's fixed strings, per language: every part's complete label set and the site's own (`site`). The parts'
// English and German sets are used as they ship (en.ts, de.ts import them). A language beyond them is one file and
// one line: write <tag>.ts (fr.ts for `fr`) with every set written out in that language: each part's labels.ts (the
// folders en.ts imports from) lists its keys with the English text to translate, and en.ts's `site` the site's own.
// Never import or spread another language's set: TypeScript cannot tell German from French. Then add it to LABELS
// below. src/content/hotel.test.ts fails while LABELS' languages differ from the context's, and on a set one language
// shares unchanged with another (`fr.contact is de.contact`).
import type { BedType, MealPlan } from '../../modules/hotel-context';
import type { ErrorLabels } from '../../app/_page-404-error/labels';
import type { ContactLabels } from '../../app/_page-contact/labels';
import type { AccessibilityLabels } from '../../app/_page-legal-accessibility/labels';
import type { ImprintLabels } from '../../app/_page-legal-imprint/labels';
import type { PrivacyLabels } from '../../app/_page-legal-privacy/labels';
import type { RoomsLabels } from '../../app/_page-rooms/labels';
import type { BreadcrumbsLabels } from '../../components/component-breadcrumbs/labels';
import type { GalleryLabels } from '../../components/section-gallery/labels';
import type { LocationLabels } from '../../components/section-location/labels';
import type { StaySearchLabels } from '../../components/section-stay-search/labels';
import type { CallLabels } from '../../components/site-call-button/labels';
import type { SiteFooterLabels } from '../../components/site-footer/labels';
import type { SiteHeaderLabels } from '../../components/site-header/labels';
import type { ConsentLabels } from '../../modules/site-cookie-consent/labels';
import { DE } from './de';
import { EN } from './en';

/** The site's own fixed strings: its navigation, its call to action, its footer and its not-found and error pages. */
export type OwnLabels = {
  /** This language's name, written in this language: its option in the language switcher ("English", "Deutsch"). */
  languageName: string;
  /** The pages' names in the navigation and the footer. */
  nav: { home: string; rooms: string; gallery: string; gettingHere: string; houseRules: string; faq: string; contact: string };
  /** The rooms menu's first entry, leading to the overview of every room. */
  allRooms: string;
  /** The header's call to action: to the booking engine, or "enquire" to the contact page when there is none. */
  book: string;
  enquire: string;
  /** The legal pages' names in the footer. */
  legal: { imprint: string; privacy: string; accessibility: string };
  /** The footer's column titles. */
  footer: { stay: string; visit: string };
  /** The page for an address the site does not have. */
  notFound: { title: string; text: string; linksLabel: string };
  /** The page shown when a page fails to render. */
  error: { title: string; text: string; home: string };
  /** The call button: its line above the links, and the names of its phone and chat links. */
  call: { title: string; phone: string; whatsapp: string };
  /** Each kind of bed, as a room's facts name it. */
  beds: Record<BedType, string>;
  /** Each meal plan, as the house rules name it. */
  mealPlans: Record<MealPlan, string>;
  /**
   * The house rules' headings and terms. `{time}`, `{from}` and `{until}` are replaced by the context's times
   * (`15:00`), written as the context gives them.
   */
  houseRules: {
    arrival: string;
    checkIn: string;
    checkOut: string;
    from: string;
    fromUntil: string;
    until: string;
    stay: string;
    cancellation: string;
    children: string;
    pets: string;
    smoking: string;
    payment: string;
    deposit: string;
    meals: string;
    more: string;
  };
};

/** Every label set the site draws, complete: a missing key fails `tsc`. */
export type SiteLabels = {
  header: Required<SiteHeaderLabels>;
  footer: Required<SiteFooterLabels>;
  consent: Required<ConsentLabels>;
  call: Required<CallLabels>;
  breadcrumbs: Required<BreadcrumbsLabels>;
  gallery: Required<GalleryLabels>;
  location: Required<LocationLabels>;
  staySearch: Required<StaySearchLabels>;
  rooms: Required<RoomsLabels>;
  contact: Required<ContactLabels>;
  imprint: Required<ImprintLabels>;
  privacy: Required<PrivacyLabels>;
  accessibility: Required<AccessibilityLabels>;
  error: Required<ErrorLabels>;
  site: OwnLabels;
};

/** The labels per language tag; its keys are the context's `languages.list`. */
export const LABELS: Record<string, SiteLabels> = {
  en: EN,
  de: DE,
};
