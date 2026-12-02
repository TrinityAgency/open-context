# Rooms Page

A hotel's room types: an overview with a card per room, and a page per room with breadcrumbs, its pictures in a
gallery, the facts, what is in the room, its accessibility and a link to book it or ask about it. One list in
`content.ts` feeds both. There is no price anywhere, by design: the booking engine shows prices and availability,
live, on its own pages. Its colours, fonts and corner radius come from your design system's tokens when you load them,
and it keeps a neutral look when you do not.

Installed at `app/page-rooms/`: the overview at `/page-rooms`, each room at `/page-rooms/<id>`. Rename the folder for
another path (`app/rooms/`) and set `ROOMS.base` in `content.ts` to match.

## Files

| File | What it is |
|---|---|
| `page.tsx` | The overview's route: `metadata` and `<RoomsPage locale={LOCALE} />`. |
| `[room]/page.tsx` | A room's route: one page per id, built ahead (`generateStaticParams`, `dynamicParams = false`); any other id answers 404. A bad or repeated id, or a room without images, stops the build, naming it. |
| `rooms-page.tsx` | `RoomsOverview` (the view) and `RoomsPage` (the view with the sample content in `main`). |
| `room-page.tsx` | `RoomDetail` (the view) and `RoomPage` (the view with the sample content in `main`). |
| `rooms.ts` | `RoomEntry`, `assertRooms`, `roomNeighbours`, `roomPaths`, `roomsNav`, `formatRoomSize`. |
| `content.ts` | `LOCALE`, `SITE_URL`, `ROOMS` (`base`, `askHref`), `META` and the sample rooms in English and German. |
| `labels.ts`, `labels.de.ts` | Every fixed string, English and German. |
| `_parts/breadcrumbs/`, `_sections/gallery/` | The breadcrumbs and the gallery (with its lightbox), each a copy of its own template. |

## Usage

Edit `content.ts`: the overview's `title` and `intro`, and one `RoomEntry` per room type, in each language you keep.

```ts
{
  id: 'classic-double',                 // the URL segment: a-z, 0-9 and single hyphens; keep it when you translate
  name: 'Classic Double',
  summary: 'A quiet double room facing the garden.',   // the card, and the page's description for search engines
  description: ['Our classic double has a queen bed…', 'The windows open onto the garden…'],
  images: [{ src: '/rooms/classic-double-1.jpg', alt: 'The queen bed under the window', width: 1200, height: 800 }],
  size: { value: 22, unit: 'm2' },      // or 'ft2'
  occupancy: { adults: 2, max: 2 },     // add children: 2 for a family room
  beds: [{ label: 'Queen bed', count: 1 }],
  amenities: ['Walk-in shower', 'Desk', 'Free wifi'],
  accessible: false,                    // true draws the accessibility region and the card's mark
  accessibility: ['Step-free route from the entrance'],  // the features of an accessible room
  view: 'Garden',
  bookHref: 'https://book.example.com/rooms/CD',          // absent: "Ask about this room" links to ROOMS.askHref
}
```

Set `ROOMS.askHref` to your contact page, and `SITE_URL` to your site's address (the breadcrumbs' data and each room
page's canonical URL use it).

### In a site with several languages

`RoomsOverview` and `RoomDetail` take their content and labels as props and read no `LOCALE`, so a site that serves
several languages at once renders them per language from its own route:

```tsx
import Link from 'next/link';
import { RoomDetail } from '@/app/page-rooms/room-page';

<main id="main" tabIndex={-1}>
  <RoomDetail
    room={room}
    rooms={rooms}
    base={`/${lang}/rooms`}
    askHref={`/${lang}/contact`}
    lang={lang}
    home={{ href: `/${lang}`, label: labels.home }}
    siteUrl="https://example.com"
    labels={labels}
    partLabels={{ breadcrumbs: breadcrumbsLabels, gallery: galleryLabels }}
    LinkComponent={Link}
  />
</main>
```

`@/` is your project's own import alias (the project root, or `src/`); adjust the path to where the files landed.

### In the header

`roomsNav(rooms, ROOMS.base, { label: 'Rooms', overview: 'All rooms' })` returns a `site-header` navigation item whose
sub-menu lists every room, after a link to the overview when you name one. `roomPaths(rooms, ROOMS.base)` lists the
overview's and every room's path, for a sitemap.

## The pages

- **Overview:** the title as the page's `h1`, the intro, and a card per room: its first picture, its name (the card's
  link, which covers the whole card), its size and how many it sleeps, its first three amenities and an "Accessible"
  mark on an accessible room. One column, two from `sm`, three from `lg`.
- **Room page:** breadcrumbs (Home, the overview, the room) with their `BreadcrumbList` data; the name as `h1`; the
  pictures in a gallery whose thumbnails open a lightbox; the description; the facts as a description list (size,
  guests, beds, view: each row only when the room has it); the amenities; an accessible room's features in a titled
  region; "Book this room" (its `bookHref`) or "Ask about this room" (`askHref`); then the previous and the next room
  (none before the first, none after the last, and no pager when there is one room).
- Numbers and sizes are written in the page's language (`26,5 m²` in German).

## Labels

Every fixed string is a label: `{count}` stands for a number, `{name}` and `{label}` for text (`sleeps: 'Sleeps
{count}'`, `bed: '{count} × {label}'`). `LOCALE` picks the English or German set; pass any other set to the views'
`labels`. The parts keep their own labels (`_parts/breadcrumbs/labels.ts`, `_sections/gallery/labels.ts`, each with a
German set): `RoomDetail` takes them as `partLabels`.

## Brand

The pages read these design tokens (CSS custom properties of the Open Context token contract, version 1). Unset, each
falls back to the neutral value in brackets, so the pages keep their neutral look with no design system loaded.

| Token | Used for | Without a design system |
|---|---|---|
| `--oc-ink` | headings, names, the facts and the first paragraph | `oklch(20.5% 0 none)` |
| `--oc-ink-body` | the intro, the description, the lists | `oklch(37.1% 0 none)` |
| `--oc-ink-muted` | the card's facts, the facts' terms, the pager's small labels | `oklch(43.9% 0 none)` |
| `--oc-surface` | the cards | `#fff` |
| `--oc-surface-sunk` | the "Accessible" mark | `oklch(97% 0 none)` |
| `--oc-line` | the cards' and the pager's borders | `oklch(92.2% 0 none)` |
| `--oc-brand`, `--oc-brand-hover`, `--oc-on-brand` | the booking or enquiry link | `oklch(20.5% 0 none)`, `oklch(37.1% 0 none)`, `#fff` |
| `--oc-focus` | every focus ring | `oklch(20.5% 0 none)` |
| `--oc-font-heading`, `--oc-font-body` | headings; the booking link | the page's font |
| `--oc-radius` | corners: 2 × on cards and pager links, 1.5 × on the booking link | `0.25rem` |

The breadcrumbs and the gallery read the same contract (their READMEs list their own). To set the tokens from a
claude.ai design system, use the `design-tokens` template and the `design-system-seed` skill; by hand, declare them once
in your global stylesheet, e.g. `:root { --oc-brand: #1d2b3a; }`.

## Keyboard and screen readers

- One `h1` per page in `main`; each card's link is named by the room's name alone, and covers the card for the pointer.
- The breadcrumbs mark the current page; the pager is a navigation named "More rooms".
- An accessible room's features are a region named "Accessibility", so a screen reader can jump to it.
- The gallery's lightbox is a modal dialog, complete by keyboard (arrows, Escape), and each thumbnail opens its picture
  without JavaScript too.

## Client islands

The gallery's lightbox (`_sections/gallery/lightbox.tsx`). Everything else renders on the server.

## Notes

- No price, rate or availability: the room type has no such field. Show them on the booking engine's pages.
- `assertRooms` runs when the room pages are built: a wrong id, an id used twice or a room without images stops the
  build with the id in the message.
- The pictures in `content.ts` are inline SVG samples, so nothing loads from another host; put yours in `public/`.
