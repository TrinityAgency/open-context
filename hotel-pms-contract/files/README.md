# Hotel PMS Contract

The contract between a hotel's agents and its property management system (PMS): six reads and one write, in the
hotel's own room ids. An adapter wraps one vendor's API behind it; `withContract` guards any adapter at runtime, so
a card number or a row the contract rules out never reaches an agent, and a hold never goes out without an approval
id.
`MockPms` answers from a fixture, and `runConformance` tells an adapter's author whether their adapter keeps the
contract.

Plain TypeScript and zod; no request, no storage, no vendor. The adapter for a real PMS is yours to write.

## What is in it

| File | |
|---|---|
| `hotel-types.ts` | the shapes as plain types (`AvailabilityRow`, `ArrivalRow`, `DepartureRow`, `Occupancy`, `Reservation`, `HoldRequest`, `Hold`, …) |
| `operations.ts` | `PmsAdapter`, `OPERATIONS` and `checkAdapter(adapter, phase)` |
| `schema.ts` | one strict zod schema per answer, `pmsFixtureSchema`, `isIsoDate` and `nextDay` |
| `contract.ts` | `withContract(adapter, { phase, roomIds? })` and `ContractError` |
| `payment-data.ts` | `findPaymentData(text)`: card numbers (Luhn) and IBANs (mod 97) in a text; `removePaymentData(text)`: the text with each replaced by `[removed]` |
| `mock.ts` | `MockPms`: a PMS in memory, answering from a fixture |
| `conformance.ts` | `runConformance(adapter, options)`: the contract's checks, as a report |
| `sample/pms.fixture.json` | an invented hotel's three room types and six reservations in May 2027, with USD rates |

## The operations

| Operation | Kind | Phase | Asks | Answers |
|---|---|---|---|---|
| `availability` | read | 1 | `{ arrival, departure, roomId? }` | `[{ roomId, total, free, lowestRate }]`, one row per room type |
| `arrivals` | read | 1 | `{ date }` | `[{ reservation, roomId, guests, channel }]` |
| `departures` | read | 1 | `{ date }` | `[{ reservation, roomId, guests, balanceDue }]` |
| `occupancy` | read | 1 | `{ date }` | `{ date, occupied, total }` |
| `reservation` | read | 1 | `{ id }` | `{ id, arrival, departure, roomId, guests, channel, status }` or `null`; never payment data |
| `invoiceFormat` | read | 1 | nothing | `{ format, standard }` (`standard`: the e-invoicing standard the PMS writes, or `null`) |
| `holdOption` | write | 2 | `{ roomId, arrival, departure, rooms, expires, approvalId }` | `{ id, expires }` |

Phase 1 agents read and draft; in phase 2 they may also place a hold, each one approved by a person. Dates are
`YYYY-MM-DD` days in the hotel's time zone. `lowestRate` and `balanceDue` are `{ amount, currency }` (ISO 4217) or
`null`: figures come only from the PMS, live. A rate is 0 or more; a balance below 0 is a credit.
`checkAdapter(adapter, phase)` names the operations an adapter lacks.

## Counting

Every adapter, the mock and the conformance suite count the same way:
- a reservation counts unless its status is `cancelled` or `no-show`;
- a counted reservation occupies night `d` when `arrival <= d < departure`: its departure day is no night;
- it is an arrival on its `arrival` day and a departure on its `departure` day;
- availability over `[arrival, departure)` is the night with the fewest free rooms, and `total` is how many rooms of
  that type the hotel has.

## Writing an adapter

1. **Map the room ids.** The contract speaks the hotel's room ids, `rooms[].id` of the `HotelContext` you loaded with
   `hotel-context`. Map your vendor's room-type codes to them inside the adapter, and back.
2. **Write the six reads first.** Return exactly the keys above: a reservation carries no card, no payment and no
   guest contact.
3. **Run the conformance suite, read-only,** against a sandbox seeded with `sample/pms.fixture.json` (or your own
   fixture, checked by `pmsFixtureSchema`):

```ts
import { pmsFixtureSchema, runConformance } from '@/src/modules/hotel-pms-contract';
import fixture from '@/src/modules/hotel-pms-contract/sample/pms.fixture.json';
import { adapter } from './my-adapter';

const report = await runConformance(adapter, {
  phase: 1,
  dates: ['2027-05-01', '2027-05-02', '2027-05-03'],
  fixture: pmsFixtureSchema.parse(fixture),
});
// { passed: ['operations', 'reservation-keys', …], failed: [{ check, message }, …] }
```

`runConformance` itself throws, before any check, for options it cannot run: no date, a date that is not a real day,
`writes` below phase 2, or a `fixture` that `pmsFixtureSchema` refuses (the message names its path,
`fixture.rooms[3].roomId`). The checks run in this order; a check that throws has failed, and a message never repeats
a value that could be payment data:

| Check | When | Passes when |
|---|---|---|
| `operations` | always | every operation of the phase is a function |
| `guarded-reads` | always | every read on the dates (availability for all rooms and for each room) passes `withContract`, so the runtime guard will accept the adapter's answers |
| `reservation-keys` | always | each reservation arriving or departing on the dates (by the adapter's own ids) has exactly the seven keys, and an unknown id answers `null` |
| `no-payment-data` | always | no string in any answer holds a card number or an IBAN |
| `inventory` | always | for each date, the availability rows' `total` add up to occupancy's `total` |
| `fixture-arrivals`, `fixture-departures`, `fixture-occupancy`, `fixture-availability` | with `fixture` | the answers equal `MockPms` on the same fixture, by the counting rules; stays are compared by room and guests, since a sandbox gives them its own ids and channel names |
| `hold-refused`, `hold-accepted` | with `writes: true` (phase 2) | a hold without an approval id or an expiry is refused (thrown at once or through the promise); a valid one is placed and lapses no later than asked |

Without `writes: true` the suite never calls `holdOption`. Run the write checks against a sandbox only, never a live
hotel's PMS.

## Guarding an adapter

Agents call the adapter through `withContract`, never directly:

```ts
import { withContract } from '@/src/modules/hotel-pms-contract';
import { adapter } from './my-adapter';

// roomIds: the hotel's room ids, e.g. ctx.rooms.map((room) => room.id) from the HotelContext you loaded
export const pms = withContract(adapter, { phase: 1, roomIds: ['classic-double', 'garden-twin', 'family-suite'] });

const rows = await pms.availability({ arrival: '2027-05-02', departure: '2027-05-04' });
```

Before the call it refuses a day that is not real (`2027-02-30`), a departure not after its arrival, a room outside
`roomIds` and payment data anywhere in the question, and it passes on only the operation's own keys. After the call
it parses the answer strictly (a key the contract does not hold, such as `card`, is refused), searches every string
for payment data, and refuses a row for a room not asked, a room answered twice, more free rooms than rooms, a lowest
rate below 0 and more rooms occupied than the hotel has. An adapter that throws is refused too, with its own words kept and payment data
removed (`arrivals: the adapter failed: …`). Each refusal is a `ContractError` with the `operation` and the `path`
(`reservation.card`, `arrivals[0].channel`, `availability[0].free`); its message never repeats payment data, and a key
that is itself payment data reads `[removed]` in the path.

`findPaymentData` reads a text in its NFKC form (full-width digits, no-break and thin spaces become plain ones), with
the digits of every script as ASCII digits (`٤١١١` is 4111), so `4111 1111 1111 1111` is found however its groups are
split and on whatever keyboard it was typed; it takes a number for a card only when it starts as one (3, 4, 5 or 6,
or 2221 to 2720) and passes the Luhn check. The first group after a `+` is a phone number's and never part of a card,
but a card written after the phone, on its line or the next, is found. To pass a guest's text
on without payment data, use `removePaymentData(text)`.

## The invariants it keeps

- **H1, the hotel's systems hold the truth.** Nothing writes past the PMS: the only write is `holdOption`, which
  `withContract` refuses in phase 1 and, in phase 2, refuses without an approval id, without an expiry, with an expiry
  after the arrival or for fewer than one room, before the adapter is called. The contract checks that an approval id
  is given, not who gave it: any non-empty id passes. So the id must come from your own approval record, written when
  a person approved this hold (the person, the hold and the time), and never from a model's tool arguments: an agent
  that could name its own approval id could approve its own write.
- **H3, no card data.** The contract has no key for payment data, the strict schemas refuse one an adapter adds,
  every string an adapter returns is searched for card numbers and IBANs, a question holding one is never passed on,
  and an adapter's own error reaches the caller with payment data removed. Payment runs on the provider's own pages.

## Peer dependencies

`zod >=3` (proven with zod 3 and zod 4).
