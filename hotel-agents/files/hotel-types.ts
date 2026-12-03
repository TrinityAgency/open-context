/**
 * The hotel family's shared vocabulary (VOCAB_VERSION 1): the declarations this member uses, word for word. Every
 * member of the family carries its own copy, so each installs and works alone.
 */
export const VOCAB_VERSION = 1;
export type Phase = 1 | 2; // 1: agents read and draft; 2: they may also act, each write with a person's approval
export type PmsReadOperation = 'availability' | 'arrivals' | 'departures' | 'occupancy' | 'reservation' | 'invoiceFormat';
export type PmsWriteOperation = 'holdOption';
