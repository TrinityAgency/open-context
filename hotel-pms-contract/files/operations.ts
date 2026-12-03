import type {
  ArrivalRow,
  AvailabilityRow,
  DepartureRow,
  Hold,
  HoldRequest,
  InvoiceFormat,
  IsoDate,
  Occupancy,
  Phase,
  PmsReadOperation,
  PmsWriteOperation,
  Reservation,
} from './hotel-types';

/**
 * What a hotel's PMS answers, in the hotel's own room ids (`rooms[].id` of its context; an adapter maps its vendor's
 * codes). Six reads, and one write that needs a person's recorded approval. A reservation never carries payment data.
 */
export interface PmsAdapter {
  availability(q: { arrival: IsoDate; departure: IsoDate; roomId?: string }): Promise<AvailabilityRow[]>;
  arrivals(q: { date: IsoDate }): Promise<ArrivalRow[]>;
  departures(q: { date: IsoDate }): Promise<DepartureRow[]>;
  occupancy(q: { date: IsoDate }): Promise<Occupancy>;
  reservation(q: { id: string }): Promise<Reservation | null>;
  invoiceFormat(): Promise<InvoiceFormat>;
  holdOption?(q: HoldRequest): Promise<Hold>;
}

export type Operation =
  | { name: PmsReadOperation; kind: 'read'; phase: 1 }
  | { name: PmsWriteOperation; kind: 'write'; phase: 2 };

/** Every operation, from the phase it is allowed in: the six reads in phase 1, the one write in phase 2. */
export const OPERATIONS: readonly Operation[] = [
  { name: 'availability', kind: 'read', phase: 1 },
  { name: 'arrivals', kind: 'read', phase: 1 },
  { name: 'departures', kind: 'read', phase: 1 },
  { name: 'occupancy', kind: 'read', phase: 1 },
  { name: 'reservation', kind: 'read', phase: 1 },
  { name: 'invoiceFormat', kind: 'read', phase: 1 },
  { name: 'holdOption', kind: 'write', phase: 2 },
];

/** The operations of `phase` (and earlier) that `adapter` does not implement as functions; empty when it is complete. */
export function checkAdapter(adapter: object, phase: Phase): Operation['name'][] {
  const methods = adapter as Record<string, unknown>;
  return OPERATIONS.filter((op) => op.phase <= phase && typeof methods[op.name] !== 'function').map((op) => op.name);
}
