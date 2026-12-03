import { z } from 'zod';
import type { IsoDate, Phase } from './hotel-types';
import { checkAdapter, type Operation, type PmsAdapter } from './operations';
import { findPaymentData, removePaymentData } from './payment-data';
import {
  arrivalRowSchema,
  availabilityRowSchema,
  departureRowSchema,
  holdSchema,
  invoiceFormatSchema,
  isIsoDate,
  occupancySchema,
  reservationSchema,
} from './schema';

/** A refusal of the contract: the operation, and the path of what broke it (`reservation.card`, `arrivals[0].channel`). */
export class ContractError extends Error {
  readonly operation: Operation['name'];
  readonly path: string;

  constructor(operation: Operation['name'], path: string, problem: string) {
    super(`${path}: ${problem}`);
    this.name = 'ContractError';
    this.operation = operation;
    this.path = path;
  }
}

export type ContractOptions = {
  /** 1: the six reads only, and holdOption always refused; 2: holdOption too, each hold with an approval id. */
  phase: Phase;
  /** The hotel's room ids (its context's `rooms[].id`); when given, a query or a row naming another room is refused. */
  roomIds?: readonly string[];
};

/**
 * The adapter, guarded. Before each call the question is checked: real days, a departure after the arrival, a known
 * room, no payment data in any value, and for a hold (phase 2 only) an approval id, an expiry on or before the
 * arrival and at least one room (H1); only the operation's own keys are passed on. After it every answer is parsed
 * strictly, so a key the contract does not hold is refused, and every string is searched for payment data (H3); a
 * row for a room not asked, a room answered twice, more free rooms than rooms and more rooms occupied than the hotel
 * has are refused too. An adapter that throws is refused as well. Every refusal is a ContractError whose message never
 * repeats payment data.
 */
export function withContract(adapter: PmsAdapter, options: ContractOptions): PmsAdapter {
  const { phase, roomIds } = options;
  if (phase !== 1 && phase !== 2) throw new Error(`withContract: phase is 1 or 2, not ${String(phase)}`);
  const missing = checkAdapter(adapter, phase);
  if (missing.length > 0) {
    const first = missing[0]!;
    refuse(first, first, `the adapter does not implement ${missing.join(', ')}, which phase ${phase} needs`);
  }
  const known = (op: Operation['name'], path: string, roomId: string) => {
    if (roomIds && !roomIds.includes(roomId)) refuse(op, path, "not one of the hotel's room ids");
  };
  const stay = (op: Operation['name'], arrival: unknown, departure: unknown) => {
    day(op, `${op}.arrival`, arrival);
    day(op, `${op}.departure`, departure);
    if (!((departure as IsoDate) > (arrival as IsoDate))) refuse(op, `${op}.departure`, 'must be after the arrival');
  };

  return {
    async availability(q) {
      const op = 'availability';
      clean(op, q);
      stay(op, q.arrival, q.departure);
      if (q.roomId !== undefined) known(op, `${op}.roomId`, q.roomId);
      const { arrival, departure, roomId } = q;
      const ask = roomId === undefined ? { arrival, departure } : { arrival, departure, roomId };
      const rows = answer(op, z.array(availabilityRowSchema), await call(op, () => adapter.availability(ask)));
      const seen = new Set<string>();
      rows.forEach((row, i) => {
        if (row.free > row.total) refuse(op, `${op}[${i}].free`, `${row.free} free rooms of ${row.total}`);
        known(op, `${op}[${i}].roomId`, row.roomId);
        if (q.roomId !== undefined && row.roomId !== q.roomId) refuse(op, `${op}[${i}].roomId`, 'answers another room than the one asked');
        if (seen.has(row.roomId)) refuse(op, `${op}[${i}].roomId`, 'a room answered twice');
        seen.add(row.roomId);
      });
      return rows;
    },

    async arrivals(q) {
      const op = 'arrivals';
      clean(op, q);
      day(op, `${op}.date`, q.date);
      const rows = answer(op, z.array(arrivalRowSchema), await call(op, () => adapter.arrivals({ date: q.date })));
      rows.forEach((row, i) => known(op, `${op}[${i}].roomId`, row.roomId));
      return rows;
    },

    async departures(q) {
      const op = 'departures';
      clean(op, q);
      day(op, `${op}.date`, q.date);
      const rows = answer(op, z.array(departureRowSchema), await call(op, () => adapter.departures({ date: q.date })));
      rows.forEach((row, i) => known(op, `${op}[${i}].roomId`, row.roomId));
      return rows;
    },

    async occupancy(q) {
      const op = 'occupancy';
      clean(op, q);
      day(op, `${op}.date`, q.date);
      const occupancy = answer(op, occupancySchema, await call(op, () => adapter.occupancy({ date: q.date })));
      if (occupancy.date !== q.date) refuse(op, `${op}.date`, 'answers another day than the one asked');
      if (occupancy.occupied > occupancy.total) {
        refuse(op, `${op}.occupied`, `${occupancy.occupied} rooms occupied of ${occupancy.total}`);
      }
      return occupancy;
    },

    async reservation(q) {
      const op = 'reservation';
      clean(op, q);
      if (typeof q.id !== 'string' || q.id === '') refuse(op, `${op}.id`, 'a reservation id is a non-empty string');
      const reservation = answer(op, reservationSchema.nullable(), await call(op, () => adapter.reservation({ id: q.id })));
      if (reservation) {
        if (!(reservation.departure > reservation.arrival)) refuse(op, `${op}.departure`, 'must be after the arrival');
        known(op, `${op}.roomId`, reservation.roomId);
      }
      return reservation;
    },

    async invoiceFormat() {
      const op = 'invoiceFormat';
      return answer(op, invoiceFormatSchema, await call(op, () => adapter.invoiceFormat()));
    },

    async holdOption(q) {
      const op = 'holdOption';
      if (phase < 2) refuse(op, op, `a write, allowed from phase 2; this adapter is guarded at phase ${phase} (H1)`);
      clean(op, q);
      if (typeof q.approvalId !== 'string' || q.approvalId.trim() === '') {
        refuse(op, `${op}.approvalId`, "a hold needs the id of a person's recorded approval (H1)");
      }
      if (!isIsoDate(q.expires)) refuse(op, `${op}.expires`, 'a hold needs the day it lapses, as YYYY-MM-DD');
      stay(op, q.arrival, q.departure);
      if (q.expires > q.arrival) refuse(op, `${op}.expires`, 'a hold must lapse on or before the arrival');
      if (!Number.isInteger(q.rooms) || q.rooms < 1) refuse(op, `${op}.rooms`, 'at least one whole room');
      if (typeof q.roomId !== 'string' || q.roomId === '') refuse(op, `${op}.roomId`, 'a room id is a non-empty string');
      known(op, `${op}.roomId`, q.roomId);
      const { roomId, arrival, departure, rooms, expires, approvalId } = q;
      const write = adapter.holdOption!.bind(adapter);
      return answer(op, holdSchema, await call(op, () => write({ roomId, arrival, departure, rooms, expires, approvalId })));
    },
  };
}

function refuse(operation: Operation['name'], path: string, problem: string): never {
  throw new ContractError(operation, path, problem);
}

function day(operation: Operation['name'], path: string, value: unknown): void {
  if (!isIsoDate(value)) refuse(operation, path, 'not a real day as YYYY-MM-DD');
}

/** A question passes on no payment data, in any of its values or keys (H3). */
function clean(operation: Operation['name'], question: object): void {
  const leak = paymentPath(question, operation);
  if (leak !== null) refuse(operation, leak, 'holds payment data (a card number or an IBAN); it is never passed on (H3)');
}

/** The adapter's call; a throw becomes a ContractError whose message keeps the adapter's words, payment data removed. */
async function call<T>(operation: Operation['name'], run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return refuse(operation, operation, `the adapter failed: ${removePaymentData(message)}`);
  }
}

/** An adapter's answer, parsed strictly and searched for payment data; refused at the first fault's path. */
function answer<T>(operation: Operation['name'], schema: z.ZodType<T>, value: unknown): T {
  const parsed = schema.safeParse(value);
  if (!parsed.success) {
    const issue = parsed.error.issues[0]!;
    const segments = issue.code === 'unrecognized_keys' ? [...issue.path, issue.keys[0] ?? ''] : issue.path;
    refuse(operation, pathOf(operation, segments), issueText(issue));
  }
  const leak = paymentPath(parsed.data, operation);
  if (leak !== null) refuse(operation, leak, 'holds payment data (a card number or an IBAN); the contract carries none (H3)');
  return parsed.data;
}

/**
 * A zod issue in words that never repeat payment data: an unknown key is named by the path alone, and zod's own
 * message (the same in zod 3 and 4) is cut before any "received …", where zod 3 repeats a refused enum value.
 */
export function issueText(issue: z.ZodIssue): string {
  if (issue.code === 'unrecognized_keys') return 'not a key of the contract';
  return removePaymentData(issue.message.split(', received')[0] ?? issue.message);
}

/** `base` and a path's segments as one path (`arrivals[0].channel`); a key that is payment data reads `[removed]`. */
export function pathOf(base: string, segments: readonly PropertyKey[]): string {
  return base + segments.map((s) => (typeof s === 'number' ? `[${s}]` : `.${safeKey(String(s))}`)).join('');
}

/** The path of the first value (a string, or a whole number of 13 digits or more) or key holding payment data, or null. */
export function paymentPath(value: unknown, path: string): string | null {
  if (typeof value === 'string') return findPaymentData(value).length > 0 ? path : null;
  if (typeof value === 'number') return Number.isInteger(value) && Math.abs(value) >= 1e12 ? paymentPath(String(value), path) : null;
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++) {
      const found = paymentPath(value[i], `${path}[${i}]`);
      if (found !== null) return found;
    }
    return null;
  }
  if (value !== null && typeof value === 'object') {
    for (const [key, item] of Object.entries(value)) {
      const at = `${path}.${safeKey(key)}`;
      if (findPaymentData(key).length > 0) return at;
      const found = paymentPath(item, at);
      if (found !== null) return found;
    }
  }
  return null;
}

function safeKey(key: string): string {
  return findPaymentData(key).length > 0 ? '[removed]' : key;
}
