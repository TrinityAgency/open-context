# starter-hotel

A hotel's website in every language it lists, built from one checked facts file: Next 16 · React 19 · Tailwind 4
(without preflight) · strict TypeScript · Vitest. It is assembled from the website kit's templates: a home page with a
stay search sent to the hotel's own booking engine, the rooms and a page per room, getting here, a gallery, questions,
house rules, a contact form, an imprint, a privacy policy, an accessibility statement and a not-found page in each
language, a language switcher, a cookie banner that asks before anything non-essential is stored or loaded, language
alternates, a sitemap and lodging data for search engines, all reading one set of design tokens that a design system
made on claude.ai sets. `next build` writes a self-contained server to `.next/standalone`.

**Everything that differs between hotels is data.** The facts (rooms, policies, facilities, questions, contact,
address, the booking engine) live once in `src/content/hotel.context.json`, in every language the site serves; the
site's own words in `src/content/text.ts`, the pictures in `src/content/photos.ts` and `public/photos/`. `pnpm test`
checks the facts file and names every fault by its path and language (`rooms[2].amenities[3].de: missing de`); `pnpm
dev` and `pnpm build` stop with the same text. No price, rate or availability stands anywhere on the site: the booking
engine shows them, live, and an amount in the facts file or the site's words fails `pnpm test` and stops `pnpm build`.

The sample hotel "Sample Bay Hotel", its rooms, reviews and pictures are invented: replace them. **Read `AGENTS.md`
before you change facts, languages, pages or legal text** (it is written for you and for a coding agent): filling the
facts file with its questionnaire, adding or removing a language, the booking engine, and what each guard test
protects.

```
pnpm install
pnpm dev                    # local development server; / leads to the default language
pnpm test && pnpm lint      # design:check, design:guards, typecheck, vitest; eslint
pnpm build && pnpm start    # starts .next/standalone/server.js (PORT, HOSTNAME from the environment)
```

`pnpm build` assembles the standalone server: after `next build`, the `postbuild` script
(`scripts/assemble-standalone.mjs`) copies `.next/static` and `public/` into `.next/standalone`, so `pnpm start`
serves the styled site and the folder can be copied to a server as it is. Every page in every language is built ahead
but the contact page, which is drawn per request.

## Languages

The context's `languages` (`{ "default": "en", "list": ["en", "de"] }` in the sample) are the site's: every one is
served at once under its own path (`/en/rooms`, `/de/rooms`), `/` leads to the default (a temporary redirect), and
`<html lang>` follows the address. Each page names its twins in the other languages and `x-default` for search
engines, and the header's switcher leads to the same page in another language. English and German labels come with
the parts; another language is data only: its texts in the context, one labels file, and its entries in the site's
words, the pictures' texts and the legal texts (`AGENTS.md`, "Adding a language"). With one language there is no
switcher. Routes stay English in every language.

## The booking engine

The site never embeds a booking engine; it links to the hotel's own. "Book" in the header leads to the engine's
address from the context, a room's page to that room's page on the engine (its code from `roomCodes`), and the stay
search under the hero sends the guest's dates and party to the engine's search in the parameters and date format the
context names, only when the guest presses its button. Without an engine (`"booking": {}`), "Book" becomes "Enquire"
and leads to the contact page, there is no stay search, and no link leads to a booking engine.

## What it is made of

Each folder below is a published template, copied in byte for byte at the version shown. Your own code (the "glue")
is everything else: the layout, the frame, the page views and routes, the content and the tests.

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

Each folder has its own `README.md` with its props, labels and keyboard behaviour; a part with layouts also lists them
(its `layout` prop). Folders starting with `_` are private to Next: they hold views, and the routes under
`src/app/[lang]/` render them.

## The design: from a claude.ai design system to every part

The `design-system-seed` skill (`npx @trinity369/use design-system-seed`) walks an agent through these steps; this
site already holds `design-tokens`, its config and the imports, so only the export, the map and the sync are left.

1. Put the export, unchanged, under `design/export/` (see `design/export/README.md`).
2. Copy `src/design-system/design-tokens/oc-map.example.json` to `design/oc-map.json` and write the map: for every
   contract token, the design's token that plays its role (read the `usage` notes on both sides; `null` only where
   the design has no such role). `src/design-system/design-tokens/README.md` has the contract's table.
3. `pnpm design:sync` checks the map and that every text stays readable on its ground in every theme, then writes
   `src/design-system/generated/tokens.css` (the design's variables and the `--oc-*` tokens), `components.css` and
   `catalog.ts`, plus fonts under `public/fonts` and brand SVGs under `public/brand`. Commit them; never edit them by
   hand. `src/app/globals.css` already imports them, so every part and the site's own code take the design at once.
4. The design's first theme is the default; another applies inside `data-theme="<theme id>"` (on `<html>` for the
   whole site).
5. To use the export's own components as well, set `prefix` in `design-sync.config.json` to the class prefix its
   `bundle.css` uses (`ds-` is a placeholder), name the components you approved in an `approved` list there, write
   thin wrappers in `src/components/ui/` and build class names with `cx` from `src/design-system/generated/catalog.ts`.
   `pnpm design:guards` refuses a wrapper that uses those classes while the list is missing.
6. After a new export: `pnpm design:sync`, then `pnpm design:diff` lists the classes that were added or removed
   and the wrappers that still use a removed one.

| script | what it does |
|---|---|
| `design:sync` | checks the map and the contrast, then writes the generated files from the export |
| `design:check` | fails when the generated files differ from a fresh run; before the first export there is nothing to check, and it passes |
| `design:diff` | lists classes added/removed since the committed catalog, and the wrappers they hit |
| `design:guards` | fails on a colour literal, an unknown wrapper class or a hand-written vendor prefix under `src/`, and on wrappers over the design's component classes without an `approved` list |

Each runs `node src/design-system/design-tokens/design-sync.mjs --config design-sync.config.json` (with `--check`,
`--diff` or `--guards`). `design-sync.mjs` belongs to the `design-tokens` part: update it by installing a newer
`design-tokens`, never by editing it. Once a design is connected, the generated files change once after an update:
`pnpm design:check` reports all three out of date until `pnpm design:sync` writes them again.

## Release

1. Fill `src/content/hotel.context.json` with the hotel's facts (`AGENTS.md`, "Filling the context"), its
   `hotel.website` your domain (or `SITE_URL` set at build time), and replace the site's words, the reviews and the
   pictures in `src/content/` and `public/photos/`, in every language.
2. Connect the contact form: replace `deliver()` in `src/app/_page-contact/deliver.ts`. Until then a production build
   answers every message with "could not be sent" and keeps what was typed, so no message is silently dropped.
3. Have the legal texts written, in every language (`src/content/legal.ts`). With your domain set, `pnpm test` names
   every legal text that still holds a placeholder, and `pnpm build` stops at the first legal page that would show
   one. The accessibility statement's conformance status is yours to state after an audit, never a test's.
4. `pnpm build`, then copy `.next/standalone` to the server and run `node server.js` there (`PORT`, `HOSTNAME` from
   the environment), behind HTTPS. A platform that builds Next itself needs only `SITE_URL` set (or the context's
   `hotel.website`). `next start` does not serve the standalone output; use `pnpm start` locally.
