import { z } from 'zod';
import type { IsoDate, Money, Reservation } from './hotel-types';

/**
 * The shape of every answer a PMS gives, in zod. Every object is strict, so a key the contract does not hold (a
 * `card`, a `payment`) is refused like a typo instead of passing through. Each schema infers exactly its type in
 * hotel-types.ts. The rules that read across a row (free rooms within the total, a stay's order, known room ids) are
 * in contract.ts; the fixture's own rules are below.
 */

/** Whether `value` is a real calendar day written as YYYY-MM-DD. */
export function isIsoDate(value: unknown): value is IsoDate {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number) as [number, number, number];
  const day = new Date(Date.UTC(y, m - 1, d));
  return day.getUTCFullYear() === y && day.getUTCMonth() === m - 1 && day.getUTCDate() === d;
}

/** The calendar day after `date` (a real YYYY-MM-DD day). */
export function nextDay(date: IsoDate): IsoDate {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10);
}

const isoDate = z.string().refine(isIsoDate, { message: 'not a real day as YYYY-MM-DD' });
const filled = z.string().min(1);
const count = z.number().int().nonnegative();
const guests = z.number().int().positive();
const reservationStatus = z.enum(['confirmed', 'tentative', 'checked-in', 'checked-out', 'cancelled', 'no-show']);

const currency = z.string().regex(/^[A-Z]{3}$/, 'not an ISO 4217 code');

/** An amount in a currency; below 0 it is a credit (a departure's balance due). */
export const moneySchema = z.object({ amount: z.number().finite(), currency }).strict();

/** A rate: an amount of 0 or more. */
const rateSchema = z.object({ amount: z.number().finite().nonnegative(), currency }).strict();

export const availabilityRowSchema = z
  .object({ roomId: filled, total: count, free: count, lowestRate: rateSchema.nullable() })
  .strict();

export const arrivalRowSchema = z.object({ reservation: filled, roomId: filled, guests, channel: z.string() }).strict();

export const departureRowSchema = z
  .object({ reservation: filled, roomId: filled, guests, balanceDue: moneySchema.nullable() })
  .strict();

export const occupancySchema = z.object({ date: isoDate, occupied: count, total: count }).strict();

export const reservationSchema = z
  .object({
    id: filled,
    arrival: isoDate,
    departure: isoDate,
    roomId: filled,
    guests,
    channel: z.string(),
    status: reservationStatus,
  })
  .strict();

export const invoiceFormatSchema = z.object({ format: filled, standard: filled.nullable() }).strict();

export const holdSchema = z.object({ id: filled, expires: isoDate }).strict();

/**
 * A PMS's state for a test: its rooms (the hotel's room ids, with how many of each), its reservations and, if given,
 * each room's lowest rate per night. MockPms answers from it; an adapter's author seeds a sandbox PMS with it and lets
 * runConformance compare the two.
 */
export type PmsFixture = {
  rooms: { roomId: string; count: number }[];
  reservations: Reservation[];
  rates?: Record<string, Money>;
};

export const pmsFixtureSchema: z.ZodType<PmsFixture> = z
  .object({
    rooms: z.array(z.object({ roomId: filled, count }).strict()).min(1),
    reservations: z.array(reservationSchema),
    rates: z.record(z.string(), rateSchema).optional(),
  })
  .strict()
  .superRefine((fixture, ctx) => {
    const rooms = new Set<string>();
    fixture.rooms.forEach((room, i) => {
      if (rooms.has(room.roomId)) ctx.addIssue({ code: 'custom', path: ['rooms', i, 'roomId'], message: `${room.roomId} is listed twice` });
      rooms.add(room.roomId);
    });
    const ids = new Set<string>();
    fixture.reservations.forEach((r, i) => {
      if (ids.has(r.id)) ctx.addIssue({ code: 'custom', path: ['reservations', i, 'id'], message: `${r.id} is listed twice` });
      ids.add(r.id);
      if (!rooms.has(r.roomId)) ctx.addIssue({ code: 'custom', path: ['reservations', i, 'roomId'], message: `${r.roomId} is not a room of the fixture` });
      if (r.departure <= r.arrival) ctx.addIssue({ code: 'custom', path: ['reservations', i, 'departure'], message: 'not after the arrival' });
    });
    for (const roomId of Object.keys(fixture.rates ?? {})) {
      if (!rooms.has(roomId)) ctx.addIssue({ code: 'custom', path: ['rates', roomId], message: `${roomId} is not a room of the fixture` });
    }
  });
