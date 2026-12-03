/**
 * The hotel family's shared vocabulary (VOCAB_VERSION 1): the declarations this member uses, word for word. Every
 * member of the family carries its own copy, so each installs and works alone. Figures appear only in the live types,
 * read from the hotel's own systems; a hotel's facts hold none.
 */
export const VOCAB_VERSION = 1;
export type IsoDate = string; // 'YYYY-MM-DD', a calendar day in the hotel's time zone
export type Phase = 1 | 2; // 1: agents read and draft; 2: they may also act, each write with a person's approval
export type Money = { amount: number; currency: string }; // ISO 4217; read live from a hotel system, never from the facts
export type ReservationStatus = 'confirmed' | 'tentative' | 'checked-in' | 'checked-out' | 'cancelled' | 'no-show';
export type AvailabilityRow = { roomId: string; total: number; free: number; lowestRate: Money | null };
export type ArrivalRow = { reservation: string; roomId: string; guests: number; channel: string };
export type DepartureRow = { reservation: string; roomId: string; guests: number; balanceDue: Money | null };
export type Occupancy = { date: IsoDate; occupied: number; total: number };
export type Reservation = {
  id: string; arrival: IsoDate; departure: IsoDate; roomId: string; guests: number; channel: string;
  status: ReservationStatus;
};
export type InvoiceFormat = { format: string; standard: string | null };
export type HoldRequest = {
  roomId: string; arrival: IsoDate; departure: IsoDate; rooms: number; expires: IsoDate; approvalId: string;
};
export type Hold = { id: string; expires: IsoDate };
export type PmsReadOperation = 'availability' | 'arrivals' | 'departures' | 'occupancy' | 'reservation' | 'invoiceFormat';
export type PmsWriteOperation = 'holdOption';
