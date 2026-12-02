// The site's own arrangement: its identity, its pages' paths, the navigation, the call to action, the footer and the
// two guard lists. The facts come from the context (src/content/hotel.ts), the words from the labels and text.ts:
// nothing here is written twice. Runtime imports stay relative (next.config.ts reads hotel.ts).
import type { Metadata } from 'next';
import type { ImprintContent } from '../app/_page-legal-imprint/legal-document';
import type { RoomEntry } from '../app/_page-rooms/rooms';
import { roomsNav } from '../app/_page-rooms/rooms';
import type { CallContent } from '../components/site-call-button/call-button';
import type { FooterColumn } from '../components/site-footer/site-footer';
import type { ContactFacts, LinkItem, PostalAddress, SiteIdentity } from '../components/site-footer/site-types';
import type { MapRef } from '../components/section-location/site-types';
import type { Cta, NavItem } from '../components/site-header/site-types';
import { bookingHref, pick, type HotelContext } from '../modules/hotel-context';
import { lodgingBusinessJsonLd, pageMetadata, type JsonLdObject } from '../utils/site-seo';
import { facilitiesFor, HOTEL, labelsFor, lodgingType, roomsFor } from './hotel';
import { LEGAL_TEXT, type LegalText } from './legal';
import { LANGUAGES, localePath, pageAlternates, type Locale } from './locale';
import { photos } from './photos';
import { TEXT, type PageMeta } from './text';

export const SITE = {
  name: HOTEL.hotel.name,
  /** The public origin: the context's `hotel.website` (the sample's is https://example.com); SITE_URL overrides it. */
  url: HOTEL.hotel.website,
};

/**
 * The site's public origin without a trailing slash: SITE_URL, else the context's `hotel.website`. With neither it
 * throws, so `pnpm test` and `pnpm build` stop: canonical URLs, alternates, the sitemap and the legal guard all need
 * the real address, and a stand-in would publish another site's.
 */
export function siteUrl(hotel: HotelContext = HOTEL): string {
  const url = process.env.SITE_URL?.trim() || hotel.hotel.website;
  if (!url) {
    throw new Error(
      'src/content/hotel.context.json: hotel.website is not set and SITE_URL is empty. The site needs its public ' +
        'address (canonical URLs, language alternates, the sitemap, the legal guard): set hotel.website, or SITE_URL when you build.',
    );
  }
  return url.replace(/\/+$/, '');
}

/** The site's identity in one language, as the parts take it: its name, its origin and its line from text.ts. */
export function siteFor(lang: Locale): SiteIdentity {
  return { name: SITE.name, url: siteUrl(), description: text(lang).tagline };
}

/** The site's text in one of the context's languages; throws for a language text.ts does not have. */
export function text(lang: Locale) {
  const value = TEXT[lang];
  if (!value) throw new Error(`src/content/text.ts: no text for ${lang}`);
  return value;
}

/**
 * A page's metadata in one language: its title and description, its canonical URL and its alternates (the same page
 * in every language and x-default, absolute on the site's URL), Open Graph and the Twitter card.
 */
export function metadataFor(lang: Locale, path: string, meta: PageMeta): Metadata {
  return pageMetadata({ site: siteFor(lang), path: localePath(lang, path), ...meta, alternates: pageAlternates(path) });
}

/** The legal pages' text in one of the context's languages (src/content/legal.ts). */
export function legalTextFor(lang: Locale): LegalText {
  const value = LEGAL_TEXT[lang];
  if (!value) throw new Error(`src/content/legal.ts: no legal text for ${lang}`);
  return value;
}

/** The imprint in one language, with the registration number the context states as the provider's last line. */
export function imprintFor(lang: Locale, hotel: HotelContext = HOTEL): ImprintContent {
  const { content } = legalTextFor(lang).imprint;
  const registration = hotel.hotel.registration;
  if (!registration) return content;
  const entry = { label: pick(registration.label, lang, 'hotel.registration.label'), value: registration.number };
  const [first, ...rest] = content.groups;
  return { ...content, groups: first ? [{ ...first, entries: [...first.entries, entry] }, ...rest] : [{ title: entry.label, entries: [entry] }] };
}

/** Each page's path below its language (`/de` + `/rooms`). A room's page is `/rooms/<room id>`. */
export const ROUTES = {
  home: '/',
  rooms: '/rooms',
  gallery: '/gallery',
  gettingHere: '/getting-here',
  houseRules: '/house-rules',
  faq: '/faq',
  contact: '/contact',
  imprint: '/imprint',
  privacy: '/privacy',
  accessibility: '/accessibility',
} as const;

/** Every page below a language, room pages included: what the sitemap lists in each language. */
export function pagePaths(rooms: RoomEntry[] = roomsFor(HOTEL.languages.default)): string[] {
  return [...Object.values(ROUTES), ...rooms.map((room) => `${ROUTES.rooms}/${room.id}`)];
}

/** The main navigation in one language: the rooms (a menu with every room), then the other pages. */
export function navFor(lang: Locale): NavItem[] {
  const l = labelsFor(lang).site;
  const at = (path: string) => localePath(lang, path);
  return [
    roomsNav(roomsFor(lang), at(ROUTES.rooms), { label: l.nav.rooms, overview: l.allRooms }),
    { href: at(ROUTES.gallery), label: l.nav.gallery },
    { href: at(ROUTES.gettingHere), label: l.nav.gettingHere },
    { href: at(ROUTES.houseRules), label: l.nav.houseRules },
    { href: at(ROUTES.faq), label: l.nav.faq },
    { href: at(ROUTES.contact), label: l.nav.contact },
  ];
}

/**
 * The header's call to action: "Book", to the hotel's own booking engine; without an engine, "Enquire", to the
 * contact page in this language.
 */
export function ctaFor(lang: Locale, hotel: HotelContext = HOTEL): Cta {
  const l = labelsFor(lang).site;
  const engine = bookingHref(hotel);
  return engine
    ? { href: engine, label: l.book, variant: 'primary' }
    : { href: localePath(lang, ROUTES.contact), label: l.enquire, variant: 'primary' };
}

/** The footer's link columns in one language. */
export function footerFor(lang: Locale): FooterColumn[] {
  const l = labelsFor(lang).site;
  const at = (path: string) => localePath(lang, path);
  return [
    {
      title: l.footer.stay,
      links: [
        { href: at(ROUTES.rooms), label: l.nav.rooms },
        { href: at(ROUTES.houseRules), label: l.nav.houseRules },
        { href: at(ROUTES.faq), label: l.nav.faq },
      ],
    },
    {
      title: l.footer.visit,
      links: [
        { href: at(ROUTES.gettingHere), label: l.nav.gettingHere },
        { href: at(ROUTES.gallery), label: l.nav.gallery },
        { href: at(ROUTES.contact), label: l.nav.contact },
      ],
    },
  ];
}

/** The legal pages in one language, linked in the footer. */
export function legalFor(lang: Locale): LinkItem[] {
  const l = labelsFor(lang).site.legal;
  return [
    { href: localePath(lang, ROUTES.imprint), label: l.imprint },
    { href: localePath(lang, ROUTES.privacy), label: l.privacy },
    { href: localePath(lang, ROUTES.accessibility), label: l.accessibility },
  ];
}

/** The footer's last line: the copyright, and the registration number when the context states one. */
export function copyrightFor(lang: Locale, hotel: HotelContext = HOTEL): string {
  const line = labelsFor(lang).footer.copyright(hotel.hotel.name);
  const registration = hotel.hotel.registration;
  if (!registration) return line;
  const label = registration.label[lang];
  if (!label) throw new Error(`src/content/hotel.context.json: hotel.registration.label.${lang}: missing ${lang}`);
  return `${line} · ${label}: ${registration.number}`;
}

/**
 * The map on the home page and the getting-here page: its title, a link to open it elsewhere and the address it embeds
 * (`embedSrc`), drawn inside ConsentGate under the `media` category, so nothing loads from the map's host before a
 * visitor allows it. Absent (the sample's way), no map is drawn and nothing is embedded.
 */
export const MAP: MapRef | undefined = undefined;

/** The hotel's email, phone and address, as the footer, the contact page and search engines read them. */
export const CONTACT: ContactFacts & { address: PostalAddress } = {
  email: HOTEL.hotel.contact.email,
  ...(HOTEL.hotel.contact.phone ? { phone: HOTEL.hotel.contact.phone } : {}),
  address: {
    street: HOTEL.hotel.address.street,
    postalCode: HOTEL.hotel.address.postalCode,
    city: HOTEL.hotel.address.city,
    country: HOTEL.hotel.address.country,
  },
};

/**
 * The home page's data for search engines in one language: the house as its schema.org lodging type with its address,
 * contact, check-in and check-out times, rooms count, official stars, facilities, pets policy, languages, picture and
 * room kinds. Never a price range or an offer: prices come from the booking engine, live.
 */
export function lodgingFor(lang: Locale): JsonLdObject {
  const { hotel, policies } = HOTEL;
  return lodgingBusinessJsonLd(siteFor(lang), {
    type: lodgingType(hotel.kind),
    contact: CONTACT,
    ...(hotel.geo ? { geo: hotel.geo } : {}),
    checkinTime: policies.checkIn.from,
    checkoutTime: policies.checkOut.until,
    numberOfRooms: hotel.roomsTotal,
    ...(hotel.stars ? { starRating: hotel.stars } : {}),
    amenities: facilitiesFor(lang).map((facility) => facility.title),
    petsAllowed: pick(policies.pets, lang, 'policies.pets'),
    availableLanguage: [...LANGUAGES],
    images: [photos(lang).hero],
    rooms: roomsFor(lang).map((room) => ({
      name: room.name,
      occupancy: room.occupancy.max,
      beds: room.beds.map((bed) => ({ type: bed.label, count: bed.count })),
      ...(room.size ? { floorSize: { value: room.size.value, unit: room.size.unit === 'ft2' ? ('FTK' as const) : ('MTK' as const) } } : {}),
      amenities: room.amenities,
    })),
  });
}

/** The call button's links in one language: WhatsApp first when the context has a number for it, then the phone. */
export function callFor(lang: Locale, hotel: HotelContext = HOTEL): CallContent {
  const l = labelsFor(lang).site.call;
  const { phone, whatsapp } = hotel.hotel.contact;
  return {
    title: l.title,
    links: [
      ...(whatsapp ? [{ kind: 'whatsapp' as const, href: `https://wa.me/${whatsapp.replace(/\D/g, '')}`, label: l.whatsapp }] : []),
      ...(phone ? [{ kind: 'phone' as const, number: phone, label: l.phone }] : []),
    ],
  };
}

/**
 * Where an amount may stand in a text after all: the paths of the warnings `pnpm test` reports (`rooms[0].description.en`,
 * `TEXT.de.home.hero.lead`). Empty, every amount fails the test: prices come from the booking engine, live. List a path
 * only for a price you state on purpose (a fixed fee for an extra) and keep it current.
 */
export const ALLOWED_AMOUNTS: string[] = [];

/**
 * Phrases that must not appear anywhere on the site; src/content/claims.test.ts checks every source file against
 * this list. The list (with the comments inside it) is the one place the phrases may be written: the test cuts it
 * out of this file before checking the rest, so keep examples inside the brackets.
 */
export const FORBIDDEN: RegExp[] = [
  // Put here what you never want to read on a page, one case-insensitive pattern per line:
  // a promise you cannot keep, an old phone number after a change, a room type you no longer have.
  // For example:
  //   /best price guaranteed/i,
  //   /always available/i,
  // The list may stay empty.
];
