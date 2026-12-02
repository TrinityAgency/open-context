# Hotel Context

A hotel's facts in one JSON file: the house, its rooms, its policies, its facilities, the questions guests ask, and how
to reach its booking engine, in every language the hotel lists. A zod schema gives the file its shape, and a check
names every fault by its path (`rooms[2].amenities[4].de: missing de`), so a site built from the file stops at build
time instead of showing a gap. The file holds no price and no availability: the booking engine shows those, live.

Plain TypeScript and zod; no React, no request, no storage.

## What is in it

| File | |
|---|---|
| `hotel-types.ts` | the shape as plain types (`HotelContext`, `Room`, `Policies`, `Facility`, `FaqEntry`, `BookingEngine`, …) |
| `schema.ts` | `hotelContextSchema`: the shape in zod, every object strict |
| `check.ts` | `checkHotelContext(input)` and `loadHotelContext(input, source?)` |
| `localize.ts` | `pick(text, lang, path?)`: one language's text, never another's |
| `booking.ts` | `bookingHref(ctx, query?)` and `staySearchProps(ctx, lang)` |
| `amounts.ts` | `findAmounts(text, { lang?, currency? })`: currency amounts written into a text |
| `sample/hotel.context.json` | an invented hotel, in English and German, that passes the check |
| `QUESTIONNAIRE.md` | the questions that fill the file, in the file's order |

## Usage

```ts
// src/content/hotel.ts
import { loadHotelContext, pick } from '@/src/modules/hotel-context';
import raw from './hotel.context.json';

export const HOTEL = loadHotelContext(raw, 'src/content/hotel.context.json');

// in a page, for the page's language
const names = HOTEL.rooms.map((room, i) => pick(room.name, 'de', `rooms[${i}].name`));
```

`loadHotelContext` returns the context or throws one error that names the file and then every fault, one per line:

```
src/content/hotel.context.json:
  rooms[2].amenities[4].de: missing de
  policies.checkIn.from: "25:00" is not a time as HH:MM (00:00 to 23:59)
  hotel.currency: "usd" is not an ISO 4217 code (three capital letters)
```

It also takes the file's text, and then names the file when the text is not JSON. `checkHotelContext` returns the
same result as data: `{ ok: true, context, warnings }` or `{ ok: false, errors, warnings }`, each problem a
`{ path, message }`. A path joins keys with `.` and indexes with `[n]`.

## The shape

`L` is a localized text: an object keyed by language tag, `{ "en": "Garden", "de": "Garten" }`.

| Key | |
|---|---|
| `version` | `1` |
| `languages` | `{ default, list }`: BCP 47 tags in canonical form (`en`, `de`, `pt-BR`, `zh-Hant`); `default` is in `list` |
| `hotel` | `name`; `kind` (`hotel`, `guesthouse`, `bed-and-breakfast`, `hostel`, `resort`, `apartment-hotel`, `holiday-let`); `stars?` (the official category only, 1 to 5); `registration?` (`{ label: L, number }`, where the law asks a house to show one); `roomsTotal`; `address` (`street`, `postalCode`, `city`, `region?`, `country` as ISO 3166-1 alpha-2); `geo?`; `timezone` (IANA); `currency` (ISO 4217, for links and reports, never for a price); `contact` (`email`, `phone?`, `whatsapp?`); `website?` |
| `rooms[]` | `id`; `name`, `summary`, `description` (`L`); `count?`; `size?` (`{ value, unit: m2 \| ft2 }`); `occupancy` (`{ adults, children?, max }`); `beds[]` (`{ type, count }`); `amenities` (`L[]`); `accessible`, with `accessibility?` (`L[]`, its features); `view?` (`L`) |
| `policies` | `checkIn` (`{ from, until? }`, `HH:MM`); `checkOut` (`{ until }`); `cancellation`, `children`, `pets`, `smoking` (`L`); `payment?` (`L`: the accepted methods, never card data); `deposit?` (`L`); `mealPlans` (`room-only`, `breakfast`, `half-board`, `full-board`, `all-inclusive`); `more?[]` (`{ id, title: L, text: L }`) |
| `facilities[]` | `{ id, name: L, description?: L, hours?: L, accessible? }` |
| `faq[]` | `{ id, question: L, answer: L, keywords: { <lang>: string[] } }`, five entries at least |
| `booking` | `engine?`: `url`; `roomUrl?` (holds `{room}`); `roomCodes?` (room id → the engine's code); `search?` (`{ action, fields: { arrival, departure, adults, children?, room? }, dateFormat, hidden? }`) |
| `tone?`, `channels?[]`, `systems?[]`, `handover?` | the agent blocks (below) |

## The rules

The schema checks the shape: types, required keys, the listed values, whole numbers, no blank name, address part,
email, engine parameter or room code, and no unknown key in any object, so `price`, `rate` or `amount` is refused
like a typo. Once the shape holds, the check reads across the file (a file with shape faults is reported for those
first; fix them and run it again for the rest):

- every `L`, every `keywords` and every `tone.never` holds exactly the listed languages: a missing one is
  `<path>.<lang>: missing <lang>`, an extra one (`en-gb`, a language the site does not serve) is refused, and an empty
  text counts as missing;
- a language tag is canonical: `pt-br` is refused with a message that names `pt-BR`; a tag is listed once, and
  `default` is in the list;
- every language has FAQ keywords, and there are five FAQ entries at least;
- ids are lowercase words joined by hyphens, unique in `rooms`, `facilities`, `faq` and `policies.more` (named at the
  second);
- there is one room type at least, and no room sleeps more adults, or more children, than its `max`;
- when every room has a `count`, the counts sum to `hotel.roomsTotal`;
- times are `HH:MM`; the country has two capitals, the currency three; the time zone is one the runtime knows;
- every URL is https; `roomUrl` holds `{room}`; every `roomCodes` key is a room id.

A currency amount in any text (`from €89`, `ab 89 €`, `89,- €`, `USD 120`, and in the hotel's own currency also
`10 euros`, `15 Euro` or `18 eur`, its names taken from the runtime for the text's language) is a warning,
`amount "€89" in text (H2)`, at the text's path: the site shows no price. A site may turn warnings into failures and
allow the few texts where a stated amount is its owner's explicit choice. `7:30`, `2 km`, `14 days`, `24/7` and a
phone number are not amounts. `findAmounts(text, { lang, currency })` is exported for a site's own texts.

## The invariants it keeps

- **H2, no numbers from content.** Prices and availability come live from the booking engine, or not at all. No key
  for them exists, the strict schema refuses one planted anywhere, and an amount in a text is reported.
- **H3, no card data.** Nothing here reads, accepts or passes on a card number; `policies.payment` names the accepted
  methods only, and payment runs on the engine's or the provider's own pages.
- **H6, honest gap.** What the file does not hold is never invented: `pick` throws on a missing language instead of
  showing another, and a missing fact stays missing for a person to answer.

## Filling it

Copy `sample/hotel.context.json` next to your site's content (for example `src/content/hotel.context.json`) and
answer `QUESTIONNAIRE.md` with the owner, in the file's order. Every answer is a fact the house stands behind: no
price, no "from" rate, no availability. Then run the check (a test that calls `loadHotelContext`, or the build): each
fault names its path. Have the owner read the finished file and confirm it before it goes live.

## Languages

`languages.list` is the set of languages the site serves, and every text holds exactly those. Adding a language is a
data change: add its tag to `list`, then a text in that language to every `L`, its keywords to every FAQ entry, and
(with a tone) its `never` list. Until each is there, the check names every one that is missing. `pick(text, lang,
path)` reads one language and throws `missing <lang> at <path>` when it is not there; it never falls back.

## Booking

The kit never embeds a booking engine; it links to the hotel's own.

```ts
import { bookingHref, staySearchProps } from '@/src/modules/hotel-context';

bookingHref(HOTEL);                                    // the engine's URL, as given, or null without an engine
bookingHref(HOTEL, { room: 'family-suite' });          // roomUrl with {room} → the room's code (or id), encoded
bookingHref(HOTEL, { arrival: '2027-03-05', departure: '2027-03-08', adults: 2 });
// with a search mapping: the action's own query, then hidden, then the fields, dates in the engine's dateFormat
staySearchProps(HOTEL, 'de');                          // the stay-search form's props, rooms named in German
```

`bookingHref` throws on an unknown room, a date that does not exist, or a departure not after the arrival. Without an
engine (`booking: {}`) it returns `null`, and a site sends its "Book" button to the contact page as "Enquire".
`staySearchProps` returns the action as written; a GET form drops an action's query on submit, so a form moves it into
hidden inputs.

## The agent blocks

`tone` (`{ address: formal | informal | first-name, style: L, never: { <lang>: string[] } }`), `channels`
(`{ kind: whatsapp | web | email | phone, servedBy: agent | person | both }[]`), `systems` (`{ kind, name, api,
adapter, fiscalDevice? }[]`: the hotel's own systems, which stay the truth for reservations, prices and invoices) and
`handover` (`{ name, channel, hours: L }`: who answers when an agent cannot) are optional. A hotel that only wants a
website leaves them out; members that read the context for guests' questions need them and check them themselves.

## Peer dependencies

`zod >=3`.
