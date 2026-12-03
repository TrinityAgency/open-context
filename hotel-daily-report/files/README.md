# Hotel Daily Report

The hotel owner's morning report, on one screen, most important first: the guests waiting for a person, the reviews
management must answer, the deadlines due, then the day's arrivals, departures and occupancy from the PMS, and the
reply drafts waiting for approval. `dailyReport` builds it as data; `renderText` writes it as one plain-text message.

Plain TypeScript; no channel, no clock, no request, no storage. Your runtime reads the PMS, the handover log and the
reviews, calls `dailyReport` each morning, and sends the message (the `message-owner` tool of the hotel's agents).

## What is in it

| File | |
|---|---|
| `hotel-types.ts` | the hotel's facts (`HotelContext`), the PMS rows (`ArrivalRow`, `DepartureRow`, `Occupancy`), `Review` |
| `report.ts` | `dailyReport(input, labels)`, `renderText(report)` and their types |
| `labels.ts` | `REPORT_LABELS`, the report's words in English |
| `labels.de.ts` | `REPORT_LABELS_DE`, the same in German |
| `payment-data.ts` | `findPaymentData(text)` and `removePaymentData(text)`, which keep card data out of the message |

## What it holds, in which order

| # | Section | Lines, in order |
|---|---|---|
| 1 | `handovers` | open handovers, oldest first: when, why, on which channel, and your summary |
| 2 | `flagged-reviews` | reviews flagged for management, most serious first (safety, health, discrimination, unscreened) |
| 3 | `deadlines` | overdue ones first (marked), then those up to 7 days ahead; later ones are left out |
| 4 | `arrivals` | today's arrivals: room, guests, reservation |
| 5 | `departures` | today's departures, those with a balance due first, with the amount |
| 6 | `occupancy` | rooms occupied tonight, of all, and the share |
| 7 | `reviews` | reviews whose reply draft waits for a person's approval, oldest first |

What needs a person comes first; the day's rooms follow; drafts come last, since they wait for no guest.

```text
Morning report for Sample Bay Hotel, May 2, 2027

Open handovers
- May 1, 5:30 AM · Payment · email: Wants to pay the deposit by bank transfer.
- May 1, 4:15 PM · Not in the hotel's facts · web chat: Asks whether yoga classes are held.

Departures today
- Family Suite, 3 guests (R-1008): $120.00 due
- Classic Double, 1 guest (R-1002)

Occupancy tonight
- 15 of 20 rooms occupied (75%)
```

## One screen

- **An empty section is left out**, so a calm day is short.
- **Each section shows at most 3 lines** and counts the rest: `more` (a number) and `moreText` (`+37 more`).
  `renderText` puts the count beside the section's title: `Arrivals today (+37 more)`.
- **`renderText` stays within 36 lines**, whatever the day holds: a title, a blank line, at most seven sections of a
  title and three lines, a blank line between them.
- **Every line is one line**: a summary, a review or a title is written on one line and cut at 80 characters.
- **A quiet day** has no section, and the report carries the `quiet` label (`Nothing needs you today.`), which
  `renderText` writes under the title.

## With and without a PMS

```ts
import { REPORT_LABELS, dailyReport, renderText } from '@/src/modules/hotel-daily-report';
// ctx: the HotelContext you loaded with hotel-context
// pms: your adapter guarded by the PMS contract's withContract (hotel-pms-contract), or null

export async function morningReport(date: string) {
  const report = dailyReport(
    {
      ctx,
      lang: 'en',
      date, // the hotel's own calendar day, 'YYYY-MM-DD'
      pms: pms
        ? {
            arrivals: await pms.arrivals({ date }),
            departures: await pms.departures({ date }),
            occupancy: await pms.occupancy({ date }),
          }
        : null,
      handovers: await yourOpenHandovers(), // { at, channel, reason, summary }[]; at: '2027-05-01T09:30:00Z'
      reviews: await yourReviews(), // { review, state: 'flagged' | 'draft-waiting', flag? }[]
      deadlines: await yourDeadlines(), // { id, date, title }[]
    },
    REPORT_LABELS,
  );
  await yourMessageToOwner(renderText(report)); // yours: the channel the owner reads
}
```

- **With a PMS**, the report reads today's arrivals, departures and occupancy, read through the PMS contract's guard.
- **Without one** (`pms: null`), the three PMS sections are absent, never zero: a report that says "0 of 0 rooms
  occupied" states a figure no system gave. The report then holds only handovers, reviews and deadlines.

`date` is the hotel's calendar day; pick it in the hotel's time zone (`ctx.hotel.timezone`). Days are written from
their calendar date, so no time zone moves them; a handover's time is written in the hotel's time zone. A room id is
written as the room's name in the report's language, or as the id when the context has no such room.

`dailyReport` throws, naming the field, for a date that is no calendar day (`date`, `deadlines[0].date`), a handover
time that is no ISO date and time with its offset, `Z` or `±hh:mm` (`handovers[0].at`: without one, the server would
read it in its own time zone), an occupancy of another day than `date` (`pms.occupancy.date`), and a flagged review
without its flag (`reviews[0].flag`).

## Another language's labels

The words are data: `REPORT_LABELS` (en) and `REPORT_LABELS_DE` (de), both `ReportLabels`. Numbers, money, dates and
percentages are never in the labels: `Intl` writes them in the report's `lang` (`75 %` and `120,00 $` in German).

```ts
import { REPORT_LABELS, type ReportLabels } from '@/src/modules/hotel-daily-report';

export const REPORT_LABELS_FR: ReportLabels = {
  ...REPORT_LABELS,
  title: 'Rapport du matin pour {hotel}, {date}',
  arrival: '{room}, {guests} ({reservation})',
  guests: { one: '{n} client', other: '{n} clients' },
  // … every key, in French
};
const report = dailyReport({ ...input, lang: 'fr' }, REPORT_LABELS_FR);
```

- A line format holds `{reservation}`, `{room}`, `{guests}` and, for `balanceDue`, `{amount}`; `occupancy` holds
  `{occupied}`, `{total}` and `{percent}`; `title` holds `{hotel}` and `{date}`; `more` holds `{n}`.
- `guests` has a form per plural rule of the language (`one`, `few`, `many`, `other`, …), chosen by
  `Intl.PluralRules`; `other` is required.
- `reasons`, `flags` and `channels` name every handover reason, review flag and channel.

## Sending it

The report writes nothing and sends nothing: the message to the owner is your runtime's, through the channel the
owner reads. Send it once each morning; the hotel's agents name that tool `message-owner`, and it is the one thing the
daily report's agent writes. A summary or a review that holds a card number or an IBAN reaches the message as
`[removed]` (H3), and so does a card number mistyped (13 to 19 digits starting as a card does, in one run or in
groups of 3 digits or more, whatever the Luhn check says), in the digits of any script. A booking id, a phone number
after its `+` and dates (`22.05.2027-25.05.2027`) pass as they are.

## The invariants it keeps

- **H2, no numbers from content.** Arrivals, departures, occupancy and balances come from the PMS rows you pass;
  without a PMS they are absent, never zero.
- **H3, no card data.** Payment data in any text from elsewhere, and a card-shaped run of digits in a summary, a
  review or a title, is `[removed]` before it reaches a line.
- **H6, an honest gap.** Every open handover is listed, oldest first, until a person closes it.

## Peer dependencies

None.
