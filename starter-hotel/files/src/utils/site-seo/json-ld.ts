import { absoluteUrl, compact } from './metadata';
import type { Author, ContactFacts, FaqItem, ImageRef, LinkItem, PostalAddress, Post, SiteIdentity } from './site-types';

/** One schema.org object as these builders return it. */
export type JsonLdObject = { '@context': 'https://schema.org'; '@type': string; [key: string]: unknown };

const CONTEXT = 'https://schema.org' as const;

/** The site's own URL, normalised (and checked: TypeError unless absolute http(s)). */
const siteHref = (site: SiteIdentity) => absoluteUrl(site.url, site.url);

/** A schema.org `PostalAddress`, as Organization and LocalBusiness carry it. */
const postalAddress = (address: PostalAddress) => ({
  '@type': 'PostalAddress',
  streetAddress: address.street,
  postalCode: address.postalCode,
  addressLocality: address.city,
  addressCountry: address.country,
});

/** schema.org `Organization`: name, url, description, logo, email, telephone, postal address, sameAs. */
export function organizationJsonLd(site: SiteIdentity, opts: { contact?: ContactFacts; sameAs?: string[] } = {}): JsonLdObject {
  const address = opts.contact?.address;
  return compact({
    '@context': CONTEXT,
    '@type': 'Organization',
    name: site.name,
    url: siteHref(site),
    description: site.description,
    logo: site.logo ? absoluteUrl(site.logo.src, site.url) : undefined,
    email: opts.contact?.email,
    telephone: opts.contact?.phone,
    address: address ? postalAddress(address) : undefined,
    sameAs: opts.sameAs && opts.sameAs.length > 0 ? opts.sameAs : undefined,
  });
}

export type Weekday = 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday' | 'Sunday';
/** One row of opening hours: the days it holds for, and the times as `HH:MM` (24 h). `closes` may be after midnight. */
export type OpeningHours = { days: Weekday[]; opens: string; closes: string };
export type LocalBusinessOptions = {
  /** A schema.org LocalBusiness type name, e.g. `MedicalBusiness`, `ProfessionalService`. Default `LocalBusiness`. */
  type?: string;
  contact: ContactFacts & { address: PostalAddress };
  geo?: { latitude: number; longitude: number };
  openingHours?: OpeningHours[];
  sameAs?: string[];
  /** e.g. `$$` or `€50–120`. */
  priceRange?: string;
};

const TYPE_NAME = /^[A-Z][A-Za-z]+$/;
const TIME = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
const inRange = (value: number, limit: number) => Number.isFinite(value) && value >= -limit && value <= limit;

function refuse(what: string): never {
  throw new Error(`localBusinessJsonLd: ${what}`);
}

/**
 * schema.org `LocalBusiness` (or the subtype `type` names): name, url, description, the logo as logo and image,
 * telephone, email, postal address, location as `GeoCoordinates`, opening hours as `OpeningHoursSpecification`,
 * sameAs, priceRange. Throws `localBusinessJsonLd: …` for a type that is not a type name, a time that is not `HH:MM`,
 * a row without days, or a latitude or longitude out of range.
 */
export function localBusinessJsonLd(site: SiteIdentity, opts: LocalBusinessOptions): JsonLdObject {
  const type = opts.type ?? 'LocalBusiness';
  if (!TYPE_NAME.test(type)) refuse(`type must be a schema.org type name such as MedicalBusiness, got ${JSON.stringify(type)}`);
  const hours = opts.openingHours ?? [];
  for (const row of hours) {
    if (row.days.length === 0) refuse('an opening hours row needs at least one day');
    if (!TIME.test(row.opens) || !TIME.test(row.closes)) {
      refuse(`opening hours are HH:MM from 00:00 to 23:59, got ${JSON.stringify(row.opens)}–${JSON.stringify(row.closes)}`);
    }
  }
  const { geo } = opts;
  if (geo && (!inRange(geo.latitude, 90) || !inRange(geo.longitude, 180))) {
    refuse(`latitude is −90…90 and longitude −180…180, got ${geo.latitude}, ${geo.longitude}`);
  }
  const logo = site.logo ? absoluteUrl(site.logo.src, site.url) : undefined;
  const business: JsonLdObject = {
    '@context': CONTEXT,
    '@type': type,
    name: site.name,
    url: siteHref(site),
    description: site.description,
    logo,
    image: logo,
    telephone: opts.contact.phone,
    email: opts.contact.email,
    address: postalAddress(opts.contact.address),
    geo: geo ? { '@type': 'GeoCoordinates', latitude: geo.latitude, longitude: geo.longitude } : undefined,
    openingHoursSpecification: hours.length
      ? hours.map((row) => ({
          '@type': 'OpeningHoursSpecification',
          dayOfWeek: row.days.map((day) => 'https://schema.org/' + day),
          opens: row.opens,
          closes: row.closes,
        }))
      : undefined,
    sameAs: opts.sameAs && opts.sameAs.length > 0 ? opts.sameAs : undefined,
    priceRange: opts.priceRange,
  };
  return compact(business);
}

/** schema.org's lodging types: a hotel, a guesthouse or B&B, a hostel, a resort, a motel, a campsite, a holiday let. */
export type LodgingType = 'LodgingBusiness' | 'Hotel' | 'Motel' | 'Hostel' | 'BedAndBreakfast' | 'Resort' | 'Campground' | 'VacationRental';
/** One kind of room, as `containsPlace` lists it. `floorSize.unit` is a UN/CEFACT code: MTK (m²) or FTK (ft²). */
export type LodgingRoom = {
  name: string;
  occupancy?: number;
  beds?: { type: string; count: number }[];
  floorSize?: { value: number; unit: 'MTK' | 'FTK' };
  amenities?: string[];
};
export type LodgingOptions = {
  /** Default `Hotel`. */
  type?: LodgingType;
  contact: ContactFacts & { address: PostalAddress };
  geo?: { latitude: number; longitude: number };
  /** `HH:MM`, 24 hours. */
  checkinTime?: string;
  /** `HH:MM`, 24 hours. */
  checkoutTime?: string;
  numberOfRooms?: number;
  /** The official category only. */
  starRating?: 1 | 2 | 3 | 4 | 5;
  amenities?: string[];
  petsAllowed?: boolean | string;
  /** Language tags, e.g. `['en', 'de']`. */
  availableLanguage?: string[];
  /** Photos of the house; their src is made absolute. Without them, the logo is the image. */
  images?: ImageRef[];
  rooms?: LodgingRoom[];
  sameAs?: string[];
};

const LODGING_TYPES: readonly string[] = ['LodgingBusiness', 'Hotel', 'Motel', 'Hostel', 'BedAndBreakfast', 'Resort', 'Campground', 'VacationRental'];

function refuseLodging(what: string): never {
  throw new Error(`lodgingBusinessJsonLd: ${what}`);
}

const features = (names: string[] | undefined) =>
  names && names.length > 0 ? names.map((name) => ({ '@type': 'LocationFeatureSpecification', name, value: true })) : undefined;

/**
 * schema.org `Hotel` (or the lodging type `type` names): name, url, description, logo, image (the photos, else the
 * logo), telephone, email, postal address, `GeoCoordinates`, check-in and check-out time, number of rooms, the star
 * rating as a `Rating`, amenities as `LocationFeatureSpecification`, petsAllowed, availableLanguage, the room kinds as
 * `HotelRoom` in `containsPlace`, sameAs. Never a priceRange or an offer: prices come from the booking engine, live.
 * Throws `lodgingBusinessJsonLd: …` for a type that is no lodging type, a time that is not `HH:MM`, a rating outside
 * 1–5, fewer than one room, or a latitude or longitude out of range.
 */
export function lodgingBusinessJsonLd(site: SiteIdentity, opts: LodgingOptions): JsonLdObject {
  const type = opts.type ?? 'Hotel';
  if (!LODGING_TYPES.includes(type)) refuseLodging(`type must be one of ${LODGING_TYPES.join(', ')}, got ${JSON.stringify(type)}`);
  for (const time of [opts.checkinTime, opts.checkoutTime]) {
    if (time !== undefined && !TIME.test(time)) refuseLodging(`check-in and check-out are HH:MM from 00:00 to 23:59, got ${JSON.stringify(time)}`);
  }
  const { starRating, numberOfRooms, geo } = opts;
  if (starRating !== undefined && !(Number.isInteger(starRating) && starRating >= 1 && starRating <= 5)) {
    refuseLodging(`starRating is a whole number from 1 to 5, got ${starRating}`);
  }
  if (numberOfRooms !== undefined && !(Number.isInteger(numberOfRooms) && numberOfRooms >= 1)) {
    refuseLodging(`numberOfRooms is a whole number of 1 or more, got ${numberOfRooms}`);
  }
  if (geo && (!inRange(geo.latitude, 90) || !inRange(geo.longitude, 180))) {
    refuseLodging(`latitude is −90…90 and longitude −180…180, got ${geo.latitude}, ${geo.longitude}`);
  }
  const logo = site.logo ? absoluteUrl(site.logo.src, site.url) : undefined;
  const images = opts.images && opts.images.length > 0 ? opts.images.map((image) => absoluteUrl(image.src, site.url)) : undefined;
  const rooms = opts.rooms && opts.rooms.length > 0 ? opts.rooms : undefined;
  return compact({
    '@context': CONTEXT,
    '@type': type,
    name: site.name,
    url: siteHref(site),
    description: site.description,
    logo,
    image: images ?? logo,
    telephone: opts.contact.phone,
    email: opts.contact.email,
    address: postalAddress(opts.contact.address),
    geo: geo ? { '@type': 'GeoCoordinates', latitude: geo.latitude, longitude: geo.longitude } : undefined,
    checkinTime: opts.checkinTime,
    checkoutTime: opts.checkoutTime,
    numberOfRooms,
    starRating: starRating === undefined ? undefined : { '@type': 'Rating', ratingValue: starRating },
    amenityFeature: features(opts.amenities),
    petsAllowed: opts.petsAllowed,
    availableLanguage: opts.availableLanguage && opts.availableLanguage.length > 0 ? opts.availableLanguage : undefined,
    containsPlace: rooms?.map((room) =>
      compact({
        '@type': 'HotelRoom',
        name: room.name,
        occupancy: room.occupancy === undefined ? undefined : { '@type': 'QuantitativeValue', maxValue: room.occupancy },
        bed: room.beds && room.beds.length > 0
          ? room.beds.map((bed) => ({ '@type': 'BedDetails', typeOfBed: bed.type, numberOfBeds: bed.count }))
          : undefined,
        floorSize: room.floorSize ? { '@type': 'QuantitativeValue', value: room.floorSize.value, unitCode: room.floorSize.unit } : undefined,
        amenityFeature: features(room.amenities),
      }),
    ),
    sameAs: opts.sameAs && opts.sameAs.length > 0 ? opts.sameAs : undefined,
  });
}

/** schema.org `WebSite`: name, url, description. */
export function websiteJsonLd(site: SiteIdentity): JsonLdObject {
  return compact({ '@context': CONTEXT, '@type': 'WebSite', name: site.name, url: siteHref(site), description: site.description });
}

/**
 * schema.org `Article` for a post at `url` (a path or absolute URL): headline, description, datePublished,
 * dateModified (updatedAt, else publishedAt), url and mainEntityOfPage, image, the authors as `Person` in
 * `post.authorIds` order, the site as publisher. Throws `unknown author id: <id>` for an id not in `authors`.
 */
export function articleJsonLd(post: Post, opts: { url: string; site: SiteIdentity; authors: Author[] }): JsonLdObject {
  const { site } = opts;
  const url = absoluteUrl(opts.url, site.url);
  const byId = new Map(opts.authors.map((a) => [a.id, a]));
  return compact({
    '@context': CONTEXT,
    '@type': 'Article',
    headline: post.title,
    description: post.description,
    datePublished: post.publishedAt,
    dateModified: post.updatedAt ?? post.publishedAt,
    url,
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
    image: post.image ? absoluteUrl(post.image.src, site.url) : undefined,
    author: post.authorIds.map((id) => {
      const author = byId.get(id);
      if (!author) throw new Error(`unknown author id: ${id}`);
      return compact({ '@type': 'Person', name: author.name, url: author.url ? absoluteUrl(author.url, site.url) : undefined });
    }),
    publisher: compact({
      '@type': 'Organization',
      name: site.name,
      url: siteHref(site),
      logo: site.logo
        ? { '@type': 'ImageObject', url: absoluteUrl(site.logo.src, site.url), width: site.logo.width, height: site.logo.height }
        : undefined,
    }),
  });
}

/** schema.org `BreadcrumbList`: positions from 1, every href made absolute against `siteUrl`. */
export function breadcrumbListJsonLd(items: LinkItem[], siteUrl: string): JsonLdObject {
  return {
    '@context': CONTEXT,
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.label,
      item: absoluteUrl(item.href, siteUrl),
    })),
  };
}

/** schema.org `FAQPage`: each item a `Question` with an accepted `Answer`. */
export function faqPageJsonLd(items: FaqItem[]): JsonLdObject {
  return {
    '@context': CONTEXT,
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: { '@type': 'Answer', text: item.answer },
    })),
  };
}

/**
 * JSON for the body of a `<script type="application/ld+json">`. `<`, `>` and `&` are written as \u003c, \u003e and
 * \u0026, so no value can end the script element or open a comment; JSON.parse reads the same object back.
 */
export function jsonLdHtml(data: unknown): string {
  return (JSON.stringify(data) ?? 'null').replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');
}
