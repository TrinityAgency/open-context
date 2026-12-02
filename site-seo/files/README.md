# Site SEO

Helpers for what search engines and link previews read: `pageMetadata` builds a page's Next metadata (title,
description, canonical URL, language alternates, Open Graph, Twitter card), and seven builders write schema.org
JSON-LD (Organization, LocalBusiness, a lodging business such as Hotel, WebSite, Article, BreadcrumbList, FAQPage)
that `JsonLd` renders safely. Plain functions and one server component.

## Usage

### Page metadata

```ts
// app/services/page.tsx
import { pageMetadata } from '@/src/utils/site-seo';
import { SITE } from '@/site'; // your SiteIdentity: { name, url, description, logo? }

export const metadata = pageMetadata({
  site: SITE,
  path: '/services',
  title: 'Services',
  description: 'What we do.',
  image: { src: '/og/services.png', alt: 'Our services', width: 1200, height: 630 },
  locale: 'en_US',
});
```

The result has `title`, `description` (default: the site's), `alternates.canonical`, `openGraph` (`website` by
default; `type: 'article'` adds `publishedTime`, `modifiedTime`, `authors`) and `twitter` (`summary_large_image` when
there is an image, else `summary`). `noIndex: true` adds `robots: { index: false, follow: false }`. Every URL is
absolute, and a key without a value (undefined or empty) is left out.

### Language alternates

A site in several languages names, on every page, the same page in each language and the one for everyone else
(`x-default`, usually the default language's). Next writes them as `<link rel="alternate" hreflang="…">`.

```ts
// app/[lang]/rooms/page.tsx
export const metadata = pageMetadata({
  site: SITE,
  path: '/en/rooms',
  title: 'Rooms',
  alternates: { languages: { en: '/en/rooms', de: '/de/rooms' }, xDefault: '/en/rooms' },
});
// alternates: { canonical: 'https://example.com/en/rooms',
//               languages: { en: 'https://example.com/en/rooms', de: 'https://example.com/de/rooms',
//                            'x-default': 'https://example.com/en/rooms' } }
```

Each path or URL is made absolute and normalised as the canonical is. A tag is written as given (`pt-BR`, `zh-Hant`).
Without `alternates` (or with an empty map) the result holds the canonical alone, as before.

### JSON-LD

```tsx
import { JsonLd, faqPageJsonLd, organizationJsonLd, websiteJsonLd } from '@/src/utils/site-seo';

<JsonLd data={[organizationJsonLd(SITE, { contact, sameAs: ['https://social.example/@us'] }), websiteJsonLd(SITE)]} />
<JsonLd data={faqPageJsonLd(faqItems)} />
```

| Builder | |
|---|---|
| `organizationJsonLd(site, { contact?, sameAs? })` | name, url, description, logo, email, telephone, `PostalAddress`, sameAs |
| `websiteJsonLd(site)` | name, url, description |
| `articleJsonLd(post, { url, site, authors })` | headline, description, datePublished, dateModified (`updatedAt`, else `publishedAt`), url and mainEntityOfPage, image, each author as a `Person` in `post.authorIds` order, the site as publisher with its logo as `ImageObject`; an id missing from `authors` throws `unknown author id: <id>` |
| `breadcrumbListJsonLd(items, siteUrl)` | positions from 1, absolute item URLs |
| `faqPageJsonLd(items)` | each `{ question, answer }` as a `Question` with an accepted `Answer` |
| `localBusinessJsonLd(site, { type?, contact, geo?, openingHours?, sameAs?, priceRange? })` | a `LocalBusiness`, or the subtype `type` names (`MedicalBusiness`, `ProfessionalService`, `LegalService`, …): name, url, description, the logo as `logo` and `image`, telephone, email, `PostalAddress` (`contact.address` is required), `GeoCoordinates`, each hours row as an `OpeningHoursSpecification`, sameAs, priceRange |
| `lodgingBusinessJsonLd(site, { type?, contact, geo?, checkinTime?, checkoutTime?, numberOfRooms?, starRating?, amenities?, petsAllowed?, availableLanguage?, images?, rooms?, sameAs? })` | a `Hotel`, or the lodging type `type` names (`BedAndBreakfast`, `Hostel`, `Resort`, `Motel`, `Campground`, `VacationRental`, `LodgingBusiness`): name, url, description, logo, image (the photos, else the logo), telephone, email, `PostalAddress`, `GeoCoordinates`, check-in and check-out time, number of rooms, the star rating as a `Rating`, amenities as `LocationFeatureSpecification`, petsAllowed, availableLanguage, each room kind as a `HotelRoom` in `containsPlace` (occupancy, beds as `BedDetails`, floor size, amenities), sameAs. Never a priceRange or an offer |

A business that people visit (a practice, a shop, an office) describes itself with `localBusinessJsonLd` instead of
`organizationJsonLd`. Opening hours are rows of days and times, `HH:MM` in 24 hours; a row may close after midnight
(`opens: '22:00', closes: '02:00'`). A type that is not a schema.org type name, a time that is not `HH:MM`, a row
without days, or a latitude or longitude out of range throws `localBusinessJsonLd: …` at build time.

```tsx
import { JsonLd, localBusinessJsonLd } from '@/src/utils/site-seo';

<JsonLd
  data={localBusinessJsonLd(SITE, {
    type: 'MedicalBusiness',
    contact: {
      phone: '+1 555 0100',
      email: 'hello@example.com',
      address: { street: '1 Sample Street', postalCode: '12345', city: 'Sampletown', country: 'US' },
    },
    geo: { latitude: 40.0012, longitude: -75.1234 },
    openingHours: [
      { days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday'], opens: '08:00', closes: '18:00' },
      { days: ['Friday'], opens: '08:00', closes: '13:00' },
    ],
  })}
/>
```

A hotel, guesthouse, hostel or holiday let describes itself with `lodgingBusinessJsonLd`. It carries no price, no
price range and no offer: prices come live from the booking engine, so the data never states one the engine does not.
A check-in or check-out time that is not `HH:MM`, a star rating that is not a whole number from 1 to 5 (the official
category only), fewer than one room, a location out of range or a type that is no lodging type throws
`lodgingBusinessJsonLd: …` at build time.

```tsx
import { JsonLd, lodgingBusinessJsonLd } from '@/src/utils/site-seo';

<JsonLd
  data={lodgingBusinessJsonLd(SITE, {
    type: 'Hotel',
    contact: {
      phone: '+1 555 0100',
      email: 'hello@example.com',
      address: { street: '1 Sample Street', postalCode: '12345', city: 'Sampletown', country: 'US' },
    },
    checkinTime: '15:00',
    checkoutTime: '11:00',
    numberOfRooms: 20,
    starRating: 3,
    amenities: ['Free wifi', 'Garden'],
    availableLanguage: ['en', 'de'],
    rooms: [{ name: 'Family Suite', occupancy: 4, beds: [{ type: 'King bed', count: 1 }, { type: 'Sofa bed', count: 1 }] }],
  })}
/>
```

Every object carries `@context: 'https://schema.org'`. Show the same content on the page that the data describes
(the FAQ's questions and answers, the article's title and authors): search engines compare them.

`JsonLd` renders one `<script type="application/ld+json">`; a list becomes a JSON array. Its body comes from
`jsonLdHtml(data)`, which writes `<`, `>` and `&` as `\u003c`, `\u003e` and `\u0026`, so a title such as
`</script>` cannot end the element or open a comment; the JSON still parses to the same object.

### URLs

```ts
import { absoluteUrl, canonicalUrl } from '@/src/utils/site-seo';

canonicalUrl('/blog/?page=2#top', 'https://example.com'); // https://example.com/blog
canonicalUrl('/', 'https://example.com');                 // https://example.com/
absoluteUrl('/og.png', 'https://example.com');            // https://example.com/og.png
```

`canonicalUrl` drops the query, the hash and a trailing slash (except on the origin root); an absolute input keeps
its own origin. Both throw a `TypeError` unless the site URL is absolute http(s).

## Props

`JsonLd`: `data` (`object | object[]`). For the functions, see above; the types (`SiteIdentity`, `ContactFacts`,
`PostalAddress`, `Post`, `Author`, `FaqItem`, `LinkItem`, `ImageRef`) are in `site-types.ts`, and
`LocalBusinessOptions`, `OpeningHours`, `Weekday`, `LodgingOptions`, `LodgingRoom` and `LodgingType` in `json-ld.ts`
(all exported from the folder's `index.ts`).

## Labels

None: nothing here is shown on the page.

## Keyboard and screen readers

Nothing visible; the tags live in the page's `head` and in script elements.

## Client islands

None. `metadata.ts` imports only Next's `Metadata` type.

## Notes

- Uses the kit's `SiteIdentity`, `Post` and `Author` shapes, so data from the other website-kit templates fits as is.
- Next's `metadataBase` is not needed: every URL is made absolute from `site.url`.
- **From 1.0:** one new builder, `localBusinessJsonLd`; the other builders and helpers return what they returned.
- **From 1.1:** one new builder, `lodgingBusinessJsonLd`, and `pageMetadata`'s optional `alternates`; without them,
  every builder and helper returns what it returned.
