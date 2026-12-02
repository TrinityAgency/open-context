# Stay Search Section

Arrival, departure and guests, sent to a hotel's own booking engine. It is a plain GET form: nothing is requested from
the engine (or any other host) before the guest submits, and submitting navigates to the engine with the dates and
guests in the parameter names and date format the engine reads. No widget, no script and no frame of the engine's are
loaded, so its prices and availability stay where they are true: on the engine's own pages. Its colours, fonts and
corner radius come from your design system's tokens when you load them, and it keeps a neutral look when you do not.
A server component; the form is the one client file.

## Usage

```tsx
import { StaySearch } from '@/components/section-stay-search/stay-search';

// your engine's search address and its parameter names (its documentation, or a search on its own page, shows them)
<StaySearch
  action="https://book.example.com/search?property=123"
  fields={{ arrival: 'checkin', departure: 'checkout', adults: 'adults', children: 'children', room: 'room' }}
  dateFormat="DD.MM.YYYY"
  hidden={{ lang: 'en' }}
  timeZone="America/New_York"
  rooms={[
    { value: 'DBL', label: 'Garden Double' },
    { value: 'TWN', label: 'Sea View Twin' },
  ]}
/>
```

`@/` is your project's own import alias (the project root, or `src/`); adjust the path to where the files landed.

With the `hotel-context` template, `staySearchProps(ctx, lang)` returns `action`, `fields`, `dateFormat`, `hidden` and
`rooms` from the hotel's facts file, in one language; pass them on with the hotel's time zone
(`<StaySearch {...props} timeZone={ctx.hotel.timezone} />`) and render nothing when it returns `null` (an engine
without a search mapping).

## Props

| Prop | What it does |
|---|---|
| `action` | The engine's search address, `https://` only (anything else throws). Its own query (`?property=123`) is sent as hidden inputs, because a browser drops an action's query when it submits a GET form. |
| `fields` | The engine's parameter names: `arrival`, `departure` and `adults`, and `children` and `room` when the engine takes them. Leave `children` or `room` out and that field is not drawn. |
| `dateFormat` | `'YYYY-MM-DD'` (the default), `'DD.MM.YYYY'`, `'DD/MM/YYYY'` or `'MM/DD/YYYY'`: what the engine reads. |
| `hidden` | Fixed parameters (a language, a source), sent after the action's own query. A key equal to a field name is sent twice: leave it out. |
| `rooms` | The room choice (`value` the engine's code for the room, `label` its name), drawn only when `fields.room` is set. Its first option, "Any room", sends no room. |
| `defaults` | The guest counts the form starts at: `{ adults: 2, children: 0 }` unless you say otherwise. |
| `max` | The highest counts on offer: `{ adults: 10, children: 10 }` unless you say otherwise. |
| `timeZone` | The hotel's time zone, an IANA name (`Europe/Berlin`; `hotel-context` holds it as `hotel.timezone`). "Today" is then the hotel's date, so a guest whose clock is already past midnight can still arrive tonight. Without it, the guest's own date. A name that is no time zone throws at render. |
| `newTab` | Opens the engine in a new tab; the button then says so in its name and shows a mark. |
| `title` | The section's heading (default: "Check availability"). In the `bar` layout it is read by screen readers only. |
| `layout` | `bar` (the default) or `stacked`; see below. |
| `labels` | The fixed strings; see below. |
| `id`, `className` | On the section. |

Exported beside the component: `formatStayDate(iso, format)`, `splitAction(action)`, `checkStay(arrival,
departure, today)` and `localIsoDate(date, timeZone?)`, the pure functions it uses.

## What the guest gets

- **With JavaScript**, the form checks the stay when the guest submits, against today's date at the hotel (with
  `timeZone`; else the guest's own date): both dates chosen, the arrival today or later, the departure at least one day after the arrival. A problem stops the submit:
  the message appears under the fields, is tied to the field by `aria-describedby` (the field is marked invalid) and
  the field takes focus; nothing is sent. For an engine that reads another date format, the dates are sent in that
  format (`05.03.2027`), each once.
- **Without JavaScript** (or before the page's script has loaded), the form is still a working form: the browser asks
  for both dates, and they are sent as ISO dates (`2027-03-05`), the only format a date input knows. An engine that
  reads another format then receives ISO dates: try your engine with them once, so you know what such a guest sees.
  "Any room" is then sent as an empty `room`.
- Guests are chosen from lists (adults from 1, children from 0), so a count is never out of range.

## Layouts

Pick one with the `layout` prop; leave it out and the section is `bar`.

| `layout` | What it draws | Example |
|---|---|---|
| `bar` | a full-width band with every field and the button in one row where the width allows, wrapping where it does not; the heading for screen readers only | `<StaySearch layout="bar" action="https://book.example.com/search" fields={{ arrival: 'checkin', departure: 'checkout', adults: 'adults' }} />` |
| `stacked` | the heading, then one field under another in one column at every width, then the button | `<StaySearch layout="stacked" title="Plan your stay" action={action} fields={fields} rooms={rooms} />` |

The section carries `data-layout` with the layout it drew.

## Brand

The section reads these design tokens (CSS custom properties of the Open Context token contract, version 1). Unset,
each falls back to the neutral value in brackets, so the section keeps its neutral look with no design system loaded.

| Token | Used for | Without a design system |
|---|---|---|
| `--oc-ink` | the heading, the labels, the fields' text, the list arrows, the message and an invalid field's border | `oklch(20.5% 0 none)` |
| `--oc-surface` | the fields' ground | `#fff` |
| `--oc-surface-sunk` | the `bar`'s band | `oklch(97% 0 none)` |
| `--oc-line-strong` | the fields' border | `oklch(87% 0 none)` |
| `--oc-brand` | the button | `oklch(20.5% 0 none)` |
| `--oc-brand-hover` | the button under the pointer | `oklch(37.1% 0 none)` |
| `--oc-on-brand` | the button's text | `#fff` |
| `--oc-focus` | the focus ring of every field and the button | `oklch(20.5% 0 none)` |
| `--oc-font-heading` | the heading | the page's font |
| `--oc-font-body` | the fields and the button | the page's font |
| `--oc-radius` | corners: 1.5 × on the fields and the button | `0.25rem` |

To set them from a claude.ai design system, use the `design-tokens` template (its `design-sync.mjs` writes them as
aliases of your design's own tokens, light and dark) and the `design-system-seed` skill. To set them by hand, declare
them once in your global stylesheet, e.g. `:root { --oc-brand: #1d2b3a; --oc-radius: 0.5rem; }`. A `data-theme` wrapper
with its own values re-brands everything inside it. The date inputs' calendar follows the page's `color-scheme`,
which `design-sync.mjs` sets per theme.

## Labels

Every fixed string is a label (`labels.ts`: the field names, "Any room", the button, the new-tab note and the three
messages). Pass the German set, or override single keys:

```tsx
import { STAY_SEARCH_LABELS_DE } from '@/components/section-stay-search/labels.de';

<StaySearch {...props} labels={STAY_SEARCH_LABELS_DE} />
<StaySearch {...props} labels={{ submit: 'Find a room' }} />
```

## Keyboard and screen readers

- A named region (`section` labelled by its `h2`), visible labels on every field, native date inputs and lists: the
  form is complete by keyboard, and Enter in a field submits it.
- A refused stay moves focus to the field at fault, marks it invalid and ties the message to it; the message area is
  also a polite live region.
- With `newTab`, the button's name ends with "(opens in a new tab)".

## Client islands

`stay-search-island.tsx` (`'use client'`): the form, its check on submit and the date conversion. The section and its
heading are rendered on the server.

## Notes

- No price, rate or availability is part of this section, by design: the engine shows them, live.
- Nothing loads from the engine before the guest submits, so the section needs no consent. What the engine's own pages
  do after that is the engine's (and its terms').
- Pass `timeZone`: without it "today" is the guest's own date, and a guest east of the hotel, already past midnight,
  is told that tonight's arrival has passed.
- `splitAction` throws at render time, so a page with a wrong action fails its build, not the guest.
