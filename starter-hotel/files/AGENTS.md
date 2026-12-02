# AGENTS.md: how this site is put together

For whoever changes this site next, a person or a coding agent. Read it before changing facts, languages, pages,
pictures or legal text. Run `pnpm test && pnpm lint` after every change; both must pass.

This is a hotel's website in every language it lists, built from one checked facts file. Everything that differs
between one hotel and the next is data: the facts, the languages, the kind of house, the booking engine (or none), the
pictures and the design. None of it needs a component changed.

## Where facts and text live

- **`src/content/hotel.context.json`**: the hotel's facts, once, in every language the site serves: the house, its
  address and contact, the rooms, the policies (check-in and check-out, cancellation, children, pets, smoking,
  payment, meal plans), the facilities, the questions guests ask, the booking engine and the blocks a later agent reads
  (`tone`, `channels`, `systems`, `handover`). `src/content/hotel.ts` reads and checks it once (`HOTEL`); every page
  takes its facts from there and never copies one. Its shape is `src/modules/hotel-context/README.md`'s.
- **`src/content/text.ts`**: the site's own words per language (`TEXT`): the line under the hotel's name, what the
  cookie banner asks for, each page's title, description and introduction, the home page's sections and their order,
  the directions on the getting-here page and the guests' reviews.
- **`src/content/labels/`**: the fixed strings per language (`LABELS`): every part's label set (buttons, field
  names, what a screen reader hears) and the site's own (`site`: the navigation, "Book" and "Enquire", the footer's
  titles, the not-found and error pages, the names of beds and meal plans, the house rules' terms, the language's own
  name in the switcher).
- **`src/content/photos.ts`** and **`public/photos/`**: the pictures (`PHOTO_TABLE`): the hero, the gallery and each
  room's, keyed by the room's `id` in the context, each with its text alternative in every language.
- **`src/content/legal.ts`**: the imprint, the privacy policy and the accessibility statement per language
  (`LEGAL_TEXT`; see "Legal text").
- **`src/content/site.ts`**: the arrangement: the pages' paths (`ROUTES`), the navigation, the header's call to
  action, the footer's columns, the map (`MAP`, none as shipped), and the guard list `FORBIDDEN`.
- **`src/content/allowed-amounts.ts`**: `ALLOWED_AMOUNTS`, the one guard list `next.config.ts` reads too (so it
  imports nothing).
- **`src/content/locale.ts`**: the languages (`LANGUAGES`, `DEFAULT_LANGUAGE`), read from the context, and the
  helpers that put a path below a language.

The context's `hotel.address.region` is not drawn on the site, nor given to search engines: where the address needs a
region (a state, a province), write it into `city` as well (`Sampletown, ST`). Every value as shipped is invented
sample data (Sample Bay Hotel, `example.com`): replace it before the site goes live.

## Filling the context

`src/modules/hotel-context/QUESTIONNAIRE.md` is the interview: ask the owner its questions in its order and write
each answer into `src/content/hotel.context.json`. Every answer is a fact the house stands behind; what the owner does
not know stays out (an optional key is left away, never guessed). Then run `pnpm test`: a fault fails it and names the
file, the path and the language (`rooms[2].amenities[3].de: missing de`), and `pnpm dev` and `pnpm build` stop with
the same text. Have the owner read the finished file and confirm it before the site goes live.

- **No price, no rate, no availability** anywhere on the site: the booking engine shows them, live. `pnpm test` fails
  on an amount in the context's texts or in `text.ts` (`from €89`, `ab 89 €`, `USD 120`), naming its path, and `pnpm
  dev` and `pnpm build` stop with the same paths (so a platform that builds without the tests refuses it too); times,
  distances, counts, phone numbers and addresses pass (`7:30`, `2 km`, `14 days`, `+1 555 0100`). The labels, the
  pictures' texts and the legal texts are not read for amounts: keep prices out of them as well.
- **`ALLOWED_AMOUNTS`** in `src/content/allowed-amounts.ts` is the one way past that: a price the owner states on
  purpose (a fixed fee for an extra bed, say) is allowed by listing the path the test names
  (`rooms[0].description.en`, `TEXT.de.home.hero.lead`). It starts empty; keep it current, since a path that moves is
  refused again. `next.config.ts` reads this file before Next starts, so it imports nothing.
- **The site's address** is the context's `hotel.website`; `SITE_URL` at build time overrides it. With neither, `pnpm
  test` and `pnpm build` stop: canonical URLs, language alternates, the sitemap and the legal guard need it.
- **The kind of house** (`hotel.kind`) picks the type search engines read: a hotel or apartment hotel is a `Hotel`, a
  guesthouse or B&B a `BedAndBreakfast`, a hostel a `Hostel`, a resort a `Resort`, a holiday let a `VacationRental`.
- **Rooms and pictures go together:** a room added to the context needs its photos under its `id` in
  `src/content/photos.ts` (and the files in `public/photos/`); `pnpm test` fails on a room without a picture and on a
  picture key that names no room.
- **The registration number** (`hotel.registration`, where a country asks for one) is drawn in the footer and on the
  imprint in every language.

## The pages

Every page exists in every language, under its language's path (`/en/rooms`, `/de/rooms`); routes stay English in
every language. `/` sends a visitor to the default language (a temporary redirect, `next.config.ts`).

| Path below the language | What | Facts from | Words from |
|---|---|---|---|
| `/` | the hero with the stay search, then the sections `TEXT.<lang>.home.order` names in its order: highlights, a rooms teaser, facilities, reviews, location, the first three questions, a call to action | the context | `text.ts` (`home`) |
| `/rooms`, `/rooms/<room id>` | every room type, and a page per room with its facts, pictures and "Book this room" (or "Ask about this room" without an engine) | the context's `rooms`, `photos.ts` | `text.ts` (`rooms`), the labels |
| `/getting-here` | the address, contact and directions (a map only once `MAP` is set, behind consent) | the context's `hotel` | `text.ts` (`gettingHere`) |
| `/gallery` | the pictures, with a lightbox | `photos.ts` (`gallery`) | `text.ts` (`gallery`) |
| `/faq` | every question and answer | the context's `faq` | `text.ts` (`faq`) |
| `/house-rules` | arrival and departure, the stay, good to know | the context's `policies` | the labels (`site.houseRules`) |
| `/contact` | the contact form, email, phone and address | the context's `hotel.contact` | `text.ts` (`contact`) |
| `/imprint`, `/privacy`, `/accessibility` | the legal pages: structure and placeholders | | `legal.ts` |
| any other address | the not-found page (HTTP 404), in the address's language, or the default's | | the labels (`site.notFound`) |

The views of the home, getting-here, gallery, FAQ and house-rules pages are the starter's own
(`src/components/hotel/`); the rooms, contact and legal views are parts. The header carries the navigation, the
language switcher (none with one language) and "Book" to the booking engine, or "Enquire" to the contact page when the
context has no engine. The footer carries the address, the contact, the registration number when the context has one,
the legal links and "Cookie settings". A phone or WhatsApp number in the context adds the call button (a bar along the
bottom on a phone, a card from tablet width); with neither there is none.

Search engines get a title, a description and the same page's address in every language (plus `x-default`, the
default language's) on every page; the home page carries the house as its lodging type, the FAQ page its questions,
a room page its breadcrumbs, and `sitemap.xml` lists every page in every language with its alternates. No price is
ever given to them either.

**The reviews** on the home page (`TEXT.<lang>.home.testimonials`) are your guests' own words, with their permission;
never invented. The sample's three are marked as samples on the page: replace them, or take `'testimonials'` out of
`order`.

## The frame

- **`src/app/[lang]/layout.tsx`** is the root layout, one per language: it draws `<html lang>` from the address,
  builds every language the context lists ahead and answers any other first segment with 404.
- **`src/components/SiteFrame.tsx`** draws what surrounds every page: the consent provider and its banner, the header
  (`SiteHeader.tsx`: the navigation, the switcher, "Book" or "Enquire"), the footer (`SiteFooter.tsx`) and the call
  button. The layout and the not-found page both draw it; a piece of chrome the site adds goes here.
- **`src/app/global-not-found.tsx`** draws the not-found page (`NotFoundView.tsx` inside the frame) for every address
  the site does not have, in the language the address names. Next gives that page no address of its own, so
  **`src/proxy.ts`** hands it the requested path in a request header, and does nothing else: never turn it into a
  rewrite or a redirect, which behind a reverse proxy can send the request back over the network. One address shape
  is the exception: an unlisted language before the contact page (`/xx/contact`, drawn per request) answers 404 with
  Next's own plain page.
- **`src/app/[lang]/error.tsx`** is the page shown when a page fails while rendering, in its language's labels.
- **`next.config.ts`** reads the context first (a fault stops `pnpm dev` and `pnpm build` at once) and sends `/` to
  the default language.

## Adding a language

Say the site should also speak French (`fr`). Six places change, all of them data; no component does:

1. **The context** (`src/content/hotel.context.json`): add `"fr"` to `languages.list`, then a French text beside every
   other language's in every text object, a French keyword list in every FAQ entry's `keywords`, and with a `tone`
   its French `never` list. `pnpm test` names each one still missing (`rooms[0].name.fr: missing fr`).
2. **The labels**: write `src/content/labels/fr.ts` exporting `FR: SiteLabels`, every set written out in French. Each
   part's `labels.ts` (the folders `en.ts` imports from) lists its keys with the English text to translate, and
   `en.ts`'s `site` lists the site's own; `languageName` is the language's name in itself (`'Français'`). Never import
   or spread another language's set: the type check cannot tell German from French, and `pnpm test` fails on a set
   one language shares unchanged with another (`fr.contact is de.contact`).
3. **The labels' index**: `import { FR } from './fr';` and `fr: FR,` in `LABELS` in `src/content/labels/index.ts`.
4. **The site's words**: an `fr` entry in `TEXT` in `src/content/text.ts`, every key of the others.
5. **The pictures' texts**: an `fr` text in every `alt` in `src/content/photos.ts`.
6. **The legal texts**: an `fr` entry in `LEGAL_TEXT` in `src/content/legal.ts`. Its words are the owner's or
   counsel's, for French readers, never a coding agent's (see "Legal text"). Until they bring them, give `fr` a copy
   of the default language's entry and make the `title` in each of its three `content` objects a placeholder
   (`'[[Mentions légales: the French text from the owner or counsel]]'`): `pnpm test` passes while the site is the
   sample, the build refuses every French legal page once the site has its own domain, and the French legal text goes
   on the list of what is still open.

`pnpm test` fails until every one of the six is there: the context check names each missing text, and the site's
tests name a language that labels, text, legal text or a picture lacks. The switcher then lists French in its own
name, every page exists at `/fr/…` with its alternates, and the sitemap names it. A language written right to left
(Arabic, Hebrew) is not supported yet: the parts draw with physical directions.

**The default language** (`languages.default`) is where `/` leads, and the language of `x-default` and of the
not-found page for an address that names no language. Changing it is one line in the context.

## Removing a language

Say the site should speak English only:

1. In the context, set `languages` to `{ "default": "en", "list": ["en"] }` and remove the German text from every
   text object, every FAQ entry's `keywords` and the `tone`'s `never` (the check refuses a language the site does not
   list, so a leftover is named).
2. Remove its entry from `LABELS` (`src/content/labels/index.ts`, with its import) and delete
   `src/content/labels/de.ts`.
3. Remove its entry from `TEXT` in `text.ts`, from `LEGAL_TEXT` in `legal.ts`, and its text from every `alt` in
   `photos.ts`.

With one language the header draws no switcher, `/` leads to `/en`, and every page's alternates name itself and
`x-default`. The pages keep their `/en/…` paths, so a second language can come back later without moving any.

## The booking engine

The site never embeds a booking engine and never shows a price; it sends a guest to the hotel's own engine. The
context's `booking.engine` says how:

- **`url`**: where "Book" leads (the header and the call to action), exactly as written, its own query included
  (`https://book.example.com/?hotel=123`).
- **`roomUrl`** and **`roomCodes`**: a room's own booking page. `roomUrl` holds `{room}`, replaced by the room's code
  in `roomCodes` (room `id` → the engine's code) or, without one, by its `id`, encoded (`Deluxe Sea/View` becomes
  `Deluxe%20Sea%2FView`). Without `roomUrl`, "Book this room" leads to `url`.
- **`search`**: the stay search under the hero, a form sent to the engine when the guest presses its button (nothing
  is sent before). `action` is the engine's search address; `fields` names the engine's own parameter for arrival,
  departure, adults and, where it takes them, children and room; `dateFormat` is how the engine wants a date
  (`YYYY-MM-DD`, `DD/MM/YYYY`, `MM/DD/YYYY` or `DD.MM.YYYY`, written with two-digit days and months: `05.03.2027`);
  `hidden` adds fixed parameters (`{ "source": "website" }`). The action's own query is sent as hidden fields, since a
  browser drops it from a form's address. The form checks the dates in the guest's language (a departure on or before
  the arrival, an arrival in the past) and keeps the guest on the page until they are right. Without JavaScript the
  form still works, but the browser sends ISO dates (`2027-03-05`), the only format a date input knows: try your
  engine with them once. Without `search` there is no stay search; "Book" stays.
- **No engine** (`"booking": {}`): "Book" becomes "Enquire" and leads to the contact page in the page's language,
  a room page asks "Ask about this room", there is no stay search, and no link leads to a booking engine. Reword the
  words that still speak of booking online: the sample's call to action (`TEXT.<lang>.home.cta`) and the context's
  `policies.cancellation` and `policies.payment`; and ask counsel to drop the engine's paragraphs from the privacy
  policy and the accessibility statement.

The engine's documentation names its parameters; try one search by hand in a browser before the site goes live, and
read where it lands. The privacy policy names the engine (see "Legal text").

## The contact form

`/<lang>/contact` shows the form, and the email, phone and address from the context. The form works without
JavaScript: the server action (`src/app/_page-contact/actions.ts`) checks the fields, quietly drops spam (a hidden
field, and a form sent within three seconds of opening the page) and hands the message to `deliver()`.

- **Replace `deliver()`** in `src/app/_page-contact/deliver.ts` with your email service, database or help desk. As
  shipped it logs in development and refuses in production, so the form answers "could not be sent" in the page's
  language and keeps what was typed, instead of dropping messages silently.
- **A phone field** is off as shipped; `src/app/_page-contact/form-config.ts` switches it on (`'optional'` or
  `'required'`), and the form and the server action both read it.
- The page is rendered per request (`export const dynamic = 'force-dynamic'`), so the time check starts when a
  visitor opens it.

## Adding a page

1. A route folder under `src/app/[lang]/`, e.g. `src/app/[lang]/spa/page.tsx`. Its default export reads `lang` from
   `params` and renders `<main id="main" tabIndex={-1}>` with exactly one `h1`; the layout brings the header, footer
   and banner. `generateMetadata` returns `metadataFor(lang, ROUTES.spa, text(lang).spa.meta)`.
2. Its path in `ROUTES` in `src/content/site.ts` (`spa: '/spa'`). The sitemap lists every path there, in every
   language, with its alternates.
3. Its text in every language: a `spa` entry in `SiteText` and in each language's `TEXT` (`src/content/text.ts`); a
   label the navigation needs goes into `OwnLabels`' `nav` and every language's labels.
4. Its link in `navFor` or `footerFor` in `site.ts`, if it belongs in the navigation or the footer.
5. Its route in the `routes` list of `src/app/pages.test.tsx`, which renders every route in every language and checks
   that it has one `h1` and that every link leads to a page the sitemap lists.

A page of your own that arranges parts is this route file and its text: its default export renders `main` with the
parts, their words from `src/content/`, and nothing else of yours (see "Growing with the kit").

## Removing a page

Say the house has no gallery: delete `src/app/[lang]/gallery`, its view (`src/components/hotel/GalleryPage.tsx`),
its `ROUTES` entry and its links in `navFor` and `footerFor`, its `gallery` entry in `SiteText` and every `TEXT`, its
label in `nav` (and every language's labels), and its line in `pages.test.tsx`'s `routes`. `pnpm test && pnpm lint`
fail until the links, the sitemap and the type check agree. The rooms, contact and legal pages stay: the navigation,
the not-found page and the footer lead there.

## Parts

These folders are published templates, copied in unchanged at the version shown. Do not edit them in place: an edit
is lost the next time the template is installed, and it is no longer the proven template.

| Folder | Template | Version |
|---|---|---|
| `src/design-system/design-tokens` | `design-tokens` | 2.1.0 |
| `src/components/site-header` | `site-header` | 2.1.0 |
| `src/components/site-footer` | `site-footer` | 2.0.0 |
| `src/modules/site-cookie-consent` | `site-cookie-consent` | 2.1.0 |
| `src/utils/site-seo` | `site-seo` | 1.2.0 |
| `src/components/site-call-button` | `site-call-button` | 1.1.0 |
| `src/components/component-breadcrumbs` | `component-breadcrumbs` | 2.0.0 |
| `src/components/section-hero` | `section-hero` | 3.0.0 |
| `src/components/section-features` | `section-features` | 3.0.0 |
| `src/components/section-gallery` | `section-gallery` | 1.0.0 |
| `src/components/section-testimonials` | `section-testimonials` | 3.0.0 |
| `src/components/section-location` | `section-location` | 1.1.0 |
| `src/components/section-faq` | `section-faq` | 3.0.1 |
| `src/components/section-cta` | `section-cta` | 3.0.0 |
| `src/components/section-stay-search` | `section-stay-search` | 1.0.0 |
| `src/app/_page-rooms` | `page-rooms` | 1.0.0 |
| `src/app/_page-contact` | `page-contact` | 2.1.0 |
| `src/app/_page-legal-imprint` | `page-legal-imprint` | 2.0.0 |
| `src/app/_page-legal-privacy` | `page-legal-privacy` | 2.0.0 |
| `src/app/_page-legal-accessibility` | `page-legal-accessibility` | 1.0.0 |
| `src/app/_page-404-error` | `page-404-error` | 2.0.0 |
| `src/modules/hotel-context` | `hotel-context` | 1.0.0 |

**A part's `content.ts` is not read here.** The parts ship their text in English and German for a site in one
language; this site gives each part its words from `src/content/` in every language it lists (the legal pages' from
`legal.ts`, the rooms' and the contact page's from the context and `text.ts`). Edit those, never a part's
`content.ts`. **The owner's files inside parts** are two: where contact messages go and whether the form asks for a
phone number, `src/app/_page-contact/deliver.ts` and `src/app/_page-contact/form-config.ts`. The context's sample,
`src/modules/hotel-context/sample/hotel.context.json`, is the part's own and stays as shipped: the site's tests break
copies of it on purpose.

To change a part's behaviour, use its props (its `layout` among them: a part's `README.md` lists its layouts), labels
and content first. If that is not enough, the change belongs in the template: change it there, then install it again
into its folder, e.g. `npx @trinity369/use section-gallery --dir src/components/section-gallery`. An install
overwrites the folder's files, so **save the owner's files above first** and put them back after. Folders starting
with `_` are private to Next: they hold views, and the route files under `src/app/[lang]/` render them.

## Growing with the kit

The website kit is a set of published templates (family `site`): sections, components, pages and the legal pages,
each proven on its own; the folders under "Parts" are some of them. Find more with
`npx @trinity369/use search <words>`, read one with `npx @trinity369/use info <slug>`, and install from this folder
(the site's root), so the record of what was installed (`.open-context.json`) stays with the site:

- **A component or a section** into its own folder: `npx @trinity369/use <slug> --dir src/components/<slug>`, then
  import it from `@/components/<slug>/…` on a page. Sections a hotel site often adds: `section-video` (an embed: see
  "Consent"), `section-team`, `section-stats`. Its words come from `src/content/text.ts` in every language, and its
  labels into every language's labels file (a set beside the others in `SiteLabels`).
- **A page** into a private folder: `npx @trinity369/use <slug> --dir src/app/_<slug>`, then its route under
  `src/app/[lang]/` as "Adding a page" says, passing it this site's words for `lang` (its `README.md` names its props).
  A page whose content is typed for English and German only takes its words from `text.ts` through its props, never
  through its `content.ts`.
- **`site-announcement-bar`** goes in `src/components/SiteFrame.tsx`, right after `<SiteHeader … />`, inside
  `ConsentProvider`, its line from `text.ts` per language.

An installed template is a copy of a published one. Change it through its props (its `layout` among them); an edit
inside its files is lost the next time it is installed. Every part reads the design tokens, so it takes the connected
design without being edited. Add each new folder to the table under "Parts", with its template and version.

**Arranging is all a site writes**, as the kit is proven: the owner's facts in the context, the site's words and
pictures in `src/content/` and `public/`, each entry written out (no helper that builds entries), the parts' props and
their order on a page, and the route, metadata, navigation, sitemap and test-list entries a new page needs. Nothing
else is written: no component, function, hook, event handler, `'use client'` file or test of your own (the starter's
views, helpers and tests are its own glue). Where the owner asks for something no part's props give, leave it to the
owner and say so: a part that is missing is a question for the kit, not code in the site.

## The design

The site's colours, fonts and corners are the design tokens every Open Context part reads (`--oc-surface`,
`--oc-ink`, `--oc-brand`, … `--oc-radius`). `src/design-system/design-tokens/` (the `design-tokens` template, a part
of this site) defines them with neutral defaults; a connected design sets them in `src/design-system/generated/`.

- **Connect a design system** made on claude.ai with the `design-system-seed` skill
  (`npx @trinity369/use design-system-seed`): put the export, unchanged, under `design/export/`, copy
  `src/design-system/design-tokens/oc-map.example.json` to `design/oc-map.json` and map every contract token to the
  design's token that plays its role (`null` where the design has none), then run `pnpm design:sync`. It checks the
  map and that every text stays readable on its ground before it writes anything; a refusal names the pair, the theme
  and both colours, and is a question for whoever owns the design, never a reason to bend the map. This site already
  holds `design-tokens`, its config (`design-sync.config.json`) and the imports in `src/app/globals.css`, so the
  skill's install and loading steps are done.
- **The site's own code** names tokens with `design-tokens`' utilities: `bg-oc-surface`, `text-oc-ink`,
  `border-oc-line`, `rounded-oc-lg`, `font-oc-heading` (its `README.md` lists them all). Never a colour literal, a
  grey or other palette class, a radius from Tailwind's scale, `font-sans`, or a radius, font or variable in brackets
  that is no token (`rounded-[6px]`, `font-[Georgia]`, `bg-[var(--color-neutral-100)]`): `pnpm design:guards`
  refuses the colour literal, `src/design-system/tokens-only.test.ts` the rest, and `pnpm test` runs both.
- **Structure** is chosen with each installed part's `layout` prop (`layout="split"`, …); the part's `README.md`
  lists its layouts and what each draws. A part is never restyled with classes.
- **The design's own components** are optional. Wrappers in `src/components/ui/` that use the export's component
  classes need an `approved` list in `design-sync.config.json` (the components you agreed to use): `pnpm design:guards`
  refuses such a wrapper while the list is missing, and a class whose component is not on it. `README.md`, "The
  design", step 5, has the steps.
- **Never edit `src/design-system/generated/`**: `pnpm design:sync` writes it. To change the design, change it in
  Claude Design, export it again over `design/export/`, run `pnpm design:sync`, then `pnpm design:diff`.
  `README.md`, "The design", has the steps and the four `design:*` scripts.
- **Updating `design-tokens`**: install a newer one over its folder
  (`npx @trinity369/use design-tokens --dir src/design-system/design-tokens`), never edit it. Once a design is
  connected, the generated files change once after an update: `pnpm design:check` reports all three (`tokens.css`,
  `components.css`, `catalog.ts`) out of date until `pnpm design:sync` writes them again; commit what it writes.

## Consent: nothing from another host before a choice

The cookie banner (`src/modules/site-cookie-consent`, drawn by `src/components/SiteFrame.tsx`) shows until the visitor
chooses, in the page's language. Until then nothing non-essential is stored and nothing is requested from another
host. The choice lives in one first-party cookie, `site_consent`; the footer's "Cookie settings" reopens it. The
categories it asks for are `consent` in each language's `TEXT`.

- **The stay search loads nothing**: it is a plain form on the site, sent to the engine only when the guest presses
  its button.
- **The map** is off as shipped (`MAP` in `site.ts` is `undefined`), so nothing is embedded. Set `MAP` (its title,
  the link to open it on the provider's site and the address it embeds, `embedSrc`) and `section-location` draws it on
  the home and getting-here pages inside `ConsentGate`: it loads only once the visitor allows `media`.
- **Any other embed from another host** (a video, a font or script from a CDN) goes inside
  `<ConsentGate category="media" fallback={…}>`, created in a client component (`'use client'`): React's server
  renderer preloads every `<img>` and `<link>` it renders, even inside a gate that is still closed. A kit part that
  embeds (`section-video`) takes the gate as a prop instead: pass `Gate={ConsentGate}`. The module's `README.md` shows
  both.
- **A new kind of use** (statistics, say) is a new entry in `consent`, in every language. Changing the list asks
  every visitor again.

## Legal text

The imprint, privacy policy and accessibility statement ship **structure and placeholders, not legal text**, in
`src/content/legal.ts`, one entry per language. Every `[[…]]` is a placeholder, highlighted on the page until
replaced. The text must come from the site's owner or their counsel, for each language the site speaks; nothing in this
site is legal advice, and a coding agent must not write, translate or fill it. A language added before its legal text
exists gets the marked copy "Adding a language" describes, which keeps the site off a real domain until the owner's
text is in. The imprint's groups are a frame for a company in
Germany or Austria: keep the ones that apply where the house is, and let counsel add what that country asks. The
privacy policy has paragraphs for the stay search and the booking engine, and for the contact form.

The accessibility statement says how accessible the site is. Its conformance status (`status`) is the owner's
statement after an audit, never the result of an automated check; the proof this site passed (axe clean on every
page in every language, the kit's rules by construction) is where an audit starts, not its outcome.

While the site's address is `https://example.com` (the sample), nothing complains about placeholders. Once it is your
domain (`hotel.website`, or `SITE_URL` as the build reads it):

- `pnpm build` refuses to render a legal page whose text in any language still holds a `[[…]]`
  (`src/content/legal-guard.ts`, called by the three legal routes), so an unfinished imprint never goes live.
- `src/content/claims.test.ts` fails and names every legal text that still holds one.

## Before going live

1. The context is the hotel's, read and confirmed by the owner; `hotel.website` (or `SITE_URL`) is your domain.
2. The site's words in `text.ts` are yours in every language, the reviews are real guests' with their permission (or
   left out), and every picture in `public/photos/` is yours, with its text alternative in every language.
3. The legal text is written by you or your counsel, in every language (see "Legal text"); the build and the tests
   stop you until every placeholder is gone.
4. `deliver()` in `src/app/_page-contact/deliver.ts` sends messages somewhere you read.
5. The booking engine's addresses lead where they should: try "Book", a room's "Book this room" and one stay search
   by hand.
6. `FORBIDDEN` in `site.ts` lists what must never appear (an old phone number, a promise you cannot keep), and
   `ALLOWED_AMOUNTS` (`allowed-amounts.ts`) only the prices you state on purpose.
7. `pnpm build && pnpm start` (see "Release" in `README.md`), then read the site in every language.

## What each guard test protects

| Test | Protects |
|---|---|
| `src/content/hotel.test.ts` | the context passes its check, and a fault deep inside (a missing language, a language the site does not list, a tag not in canonical form, a room id used twice, a syntax error) stops `pnpm test` and the build, naming the file and the path; no amount in the context or the site's text but where `ALLOWED_AMOUNTS` lists it, and the build refuses one too; labels, text and legal text exist for exactly the context's languages, and no language borrows another's label set; every room has pictures and every picture key is a room, every `alt` holds exactly the languages; each room maps into each language; the alternates and the language of an address; the site's address; "Book" to the engine, or "Enquire" to the contact page without one |
| `src/app/pages.test.tsx` | in every language: the frame starts with the skip link, links every other language with `hreflang` and `lang` (no switcher with one language), names the address, the legal pages and the cookie settings in the footer and draws the banner in that language; every route renders one `main#main` with one `h1`, nothing inside marked with another `lang`; every link leads to a page of that language the sitemap lists, or a file in `public/`; "Book this room" is the room's engine page; the house rules show the context's times; the home page carries the lodging type without a price and the stay search goes to the engine (none without a search mapping); the FAQ page carries its questions; the not-found view leads home in its language; the sitemap lists every page in every language with its alternates |
| `src/content/claims.test.ts` | no source file states a `FORBIDDEN` phrase, however it is wrapped; no legal placeholder is left in any language once the site has its own domain |
| `src/content/legal-guard.test.ts` | the build-time guard: legal placeholders render on the sample domain only |
| `src/design-system/tokens-only.test.ts` | the classes in every file under `src/` but the generated design files, the tests and the copy (`src/content/`, a part's `content.ts` and `labels`): no palette, white or black colour class, no radius from Tailwind's scale, no `font-sans` or `font-serif`, no radius, font or variable in brackets but a token (a step of `--oc-radius`, a weight or a contract font, an `--oc-*` variable); design-sync's guards report nothing |
| `pnpm design:check`, `pnpm design:guards` | the generated design files match the export (before the first export there is nothing to check); no colour literal, unknown wrapper class or hand-written vendor prefix under `src/`, and no wrapper over the design's component classes without an `approved` list in `design-sync.config.json` |
| `pnpm typecheck` | the whole site, parts included, type-checks strictly: a label set missing a key fails here |
