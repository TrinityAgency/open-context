import type { HoldRequest, IsoDate, Phase } from './hotel-types';
import { issueText, pathOf, paymentPath, withContract } from './contract';
import { MockPms } from './mock';
import { checkAdapter, type PmsAdapter } from './operations';
import { removePaymentData } from './payment-data';
import { isIsoDate, nextDay, pmsFixtureSchema, reservationSchema, type PmsFixture } from './schema';

export type ConformanceOptions = {
  /** The phase the adapter is meant for: 1 (reads) or 2 (reads and holdOption). */
  phase: Phase;
  /** The days to read (YYYY-MM-DD); pick days with arrivals and departures. */
  dates: IsoDate[];
  /** The fixture the adapter's sandbox was seeded with; adds the fixture-* checks against the counting rules. */
  fixture?: PmsFixture;
  /** Phase 2 only: also call holdOption, once refused and once accepted. Never against a live hotel's PMS. */
  writes?: boolean;
};

export type ConformanceReport = { passed: string[]; failed: { check: string; message: string }[] };

const RESERVATION_KEYS = ['arrival', 'channel', 'departure', 'guests', 'id', 'roomId', 'status'];

/**
 * Runs the contract's checks against an adapter, in this order, and reports each as passed or failed (a check that
 * throws has failed). It needs no test framework, so an adapter's author can run it from a script or any test runner.
 * - Read-only on live data: `operations`, `guarded-reads` (every read through withContract, so an adapter that passes
 *   is one the runtime guard accepts), `reservation-keys`, `no-payment-data`, `inventory`.
 * - With a `fixture`: `fixture-arrivals`, `fixture-departures`, `fixture-occupancy`, `fixture-availability`, each
 *   against MockPms answering from the same fixture (the contract's counting rules). Stays are compared by room and
 *   guests, never by id or channel: a sandbox seeded with the fixture gives its stays its own ids and channel names.
 * - Only with `writes: true`: `hold-refused` and `hold-accepted`. Without it, holdOption is never called.
 * A message names the day, the reservation id, the room or the key at fault; payment data is removed from every one.
 */
export async function runConformance(adapter: PmsAdapter, options: ConformanceOptions): Promise<ConformanceReport> {
  const { phase, dates, fixture, writes = false } = options;
  if (dates.length === 0) throw new Error('runConformance needs at least one date (YYYY-MM-DD) to read');
  for (const date of dates) {
    if (!isIsoDate(date)) throw new Error(`runConformance: ${date} is not a real day as YYYY-MM-DD`);
  }
  if (writes && phase !== 2) throw new Error('runConformance: writes are checked at phase 2 only; pass phase: 2');
  if (fixture) {
    const parsed = pmsFixtureSchema.safeParse(fixture);
    if (!parsed.success) {
      const issue = parsed.error.issues[0]!;
      throw new Error(`runConformance: ${pathOf('fixture', issue.path)}: ${issueText(issue)}`);
    }
  }

  const report: ConformanceReport = { passed: [], failed: [] };
  const check = async (name: string, run: () => Promise<void>) => {
    try {
      await run();
      report.passed.push(name);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      report.failed.push({ check: name, message: removePaymentData(message) });
    }
  };
  const night = (date: IsoDate) => ({ arrival: date, departure: nextDay(date) });
  // the adapter's own ids: a sandbox gives the fixture's stays ids of its own
  const reservationIds = async (): Promise<string[]> => {
    const ids = new Set<string>();
    for (const date of dates) {
      for (const row of await adapter.arrivals({ date })) ids.add(row.reservation);
      for (const row of await adapter.departures({ date })) ids.add(row.reservation);
    }
    return [...ids];
  };

  await check('operations', async () => {
    const missing = checkAdapter(adapter, phase);
    if (missing.length > 0) fail(`missing at phase ${phase}: ${missing.join(', ')}`);
  });

  await check('guarded-reads', async () => {
    const pms = withContract(adapter, { phase: 1, roomIds: fixture?.rooms.map((room) => room.roomId) });
    await pms.invoiceFormat();
    for (const date of dates) {
      const rows = await pms.availability(night(date));
      for (const row of rows) await pms.availability({ ...night(date), roomId: row.roomId });
      await pms.arrivals({ date });
      await pms.departures({ date });
      await pms.occupancy({ date });
    }
    for (const id of await reservationIds()) await pms.reservation({ id });
  });

  await check('reservation-keys', async () => {
    const ids = await reservationIds();
    if (ids.length === 0) fail('no reservation arrives or departs on the dates given: pass dates with arrivals');
    for (const id of ids) {
      const r = await adapter.reservation({ id });
      if (r === null) fail(`reservation ${id} is listed but not found`);
      const keys = Object.keys(r).sort();
      const extra = keys.filter((key) => !RESERVATION_KEYS.includes(key));
      const lacking = RESERVATION_KEYS.filter((key) => !keys.includes(key));
      if (extra.length > 0) fail(`reservation ${id} holds keys the contract does not: ${extra.join(', ')}`);
      if (lacking.length > 0) fail(`reservation ${id} lacks ${lacking.join(', ')}`);
      const parsed = reservationSchema.safeParse(r);
      if (!parsed.success) {
        const issue = parsed.error.issues[0]!;
        fail(`${pathOf(`reservation ${id}`, issue.path)}: ${issueText(issue)}`);
      }
    }
    if ((await adapter.reservation({ id: 'conformance-no-such-reservation' })) !== null) {
      fail('an unknown reservation id must answer null');
    }
  });

  await check('no-payment-data', async () => {
    const answers: [string, unknown][] = [['invoiceFormat()', await adapter.invoiceFormat()]];
    for (const date of dates) {
      answers.push([`availability(${date})`, await adapter.availability(night(date))]);
      answers.push([`arrivals(${date})`, await adapter.arrivals({ date })]);
      answers.push([`departures(${date})`, await adapter.departures({ date })]);
      answers.push([`occupancy(${date})`, await adapter.occupancy({ date })]);
    }
    for (const id of await reservationIds()) answers.push([`reservation(${id})`, await adapter.reservation({ id })]);
    for (const [label, value] of answers) {
      const at = paymentPath(value, label);
      if (at !== null) fail(`${at} holds payment data (a card number or an IBAN)`);
    }
  });

  await check('inventory', async () => {
    for (const date of dates) {
      const rooms = (await adapter.availability(night(date))).reduce((sum, row) => sum + row.total, 0);
      const { total } = await adapter.occupancy({ date });
      if (rooms !== total) fail(`${date}: availability counts ${rooms} rooms, occupancy ${total}`);
    }
  });

  if (fixture) {
    const reference = new MockPms(fixture);

    await check('fixture-arrivals', async () => {
      for (const date of dates) sameStays(`${date} arrivals`, await adapter.arrivals({ date }), await reference.arrivals({ date }));
    });

    await check('fixture-departures', async () => {
      for (const date of dates) {
        sameStays(`${date} departures`, await adapter.departures({ date }), await reference.departures({ date }));
      }
    });

    await check('fixture-occupancy', async () => {
      for (const date of dates) {
        const actual = await adapter.occupancy({ date });
        const expected = await reference.occupancy({ date });
        if (actual.occupied !== expected.occupied) {
          fail(`${date}: ${actual.occupied} rooms occupied, the fixture holds ${expected.occupied}`);
        }
      }
    });

    await check('fixture-availability', async () => {
      const first = [...dates].sort()[0]!;
      const last = [...dates].sort().at(-1)!;
      const span = { arrival: first, departure: nextDay(last) };
      const stays = [...dates.map(night), span, ...fixture.rooms.map((room) => ({ ...span, roomId: room.roomId }))];
      for (const stay of stays) {
        const label = `${stay.arrival} to ${stay.departure}${'roomId' in stay ? ` (${stay.roomId})` : ''}`;
        const actual = await adapter.availability(stay);
        const expected = await reference.availability(stay);
        if (actual.length !== expected.length) fail(`${label}: ${actual.length} rows, the fixture has ${expected.length} rooms`);
        for (const want of expected) {
          const got = actual.find((row) => row.roomId === want.roomId);
          if (!got) fail(`${label}: no row for ${want.roomId}`);
          if (got.total !== want.total || got.free !== want.free) {
            fail(`${label}: ${want.roomId} answers ${got.free} free of ${got.total}, the fixture ${want.free} of ${want.total}`);
          }
        }
      }
    });
  }

  if (writes) {
    const request = async (): Promise<HoldRequest> => {
      const day = [...dates].sort()[0]!;
      const roomId = fixture?.rooms[0]?.roomId ?? (await adapter.availability(night(day)))[0]?.roomId;
      if (roomId === undefined) fail('no room to hold: availability answered no row');
      return { roomId, arrival: day, departure: nextDay(day), rooms: 1, expires: day, approvalId: 'conformance-approval' };
    };

    await check('hold-refused', async () => {
      if (!adapter.holdOption) fail('the adapter has no holdOption');
      const valid = await request();
      const unsafe: [string, HoldRequest][] = [
        ['an approval id', { ...valid, approvalId: '' }],
        ['an expiry', { ...valid, expires: '' }],
      ];
      const holdOption = adapter.holdOption.bind(adapter);
      for (const [what, q] of unsafe) {
        // a refusal thrown at once, before any promise, counts as one thrown through the promise
        const accepted = await new Promise((resolve) => resolve(holdOption(q))).then(
          () => true,
          () => false,
        );
        if (accepted) fail(`holdOption accepted a hold without ${what} (H1)`);
      }
    });

    await check('hold-accepted', async () => {
      const valid = await request();
      const hold = await withContract(adapter, { phase: 2 }).holdOption!(valid);
      if (hold.expires > valid.expires) fail(`the hold lapses on ${hold.expires}, after the ${valid.expires} asked for`);
    });
  }

  return report;
}

function fail(message: string): never {
  throw new Error(message);
}

/** The same stays, by room and guests (ids and channel names are the sandbox's own); a difference lists both sides. */
function sameStays(
  label: string,
  actual: readonly { roomId: string; guests: number }[],
  expected: readonly { roomId: string; guests: number }[],
): void {
  const stays = (rows: readonly { roomId: string; guests: number }[]) =>
    rows.map((row) => `${row.roomId} (${row.guests} guests)`).sort().join(', ') || 'none';
  if (stays(actual) !== stays(expected)) fail(`${label}: expected ${stays(expected)}, got ${stays(actual)}`);
}
