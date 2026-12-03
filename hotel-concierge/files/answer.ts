import { readFigures, type Figure } from './figures';
import type { HandoverReason } from './hotel-types';
import { holds, normalize } from './match';
import type { ConciergePacket } from './packet';
import { findPaymentData } from './payment-data';

/** Why an answer is refused: a figure the packet does not hold (by its kind), payment data, or a `never` phrase. */
export type AnswerProblem = { kind: Figure['kind'] | 'payment' | 'phrase'; text: string };

/**
 * The keys of every figure the packet holds: its entries (question and answer), its live rows (free rooms, lowest
 * rate, and the stay's dates, with and without the year), the booking link, the person's name and hours, and the
 * hotel's name and contact. A row's total is not one of them: the model is never shown it, so a count equal to it
 * (`4 suites are free` when 3 of 4 are) is refused, not taken for the free rooms. An amount comes only from a live
 * row (H2): one the hotel wrote into its facts (`Parking costs 15 USD a day`) is held by no key, so an answer
 * repeating it is refused.
 */
function packetKeys(packet: ConciergePacket): Set<string> {
  const options = { lang: packet.lang, currency: packet.hotel.currency };
  const keys = new Set<string>();
  const read = (text: string) => {
    for (const figure of readFigures(text, options)) if (figure.kind !== 'amount') keys.add(figure.key);
  };
  for (const entry of packet.entries) {
    read(entry.question);
    read(entry.answer);
  }
  if (packet.live) {
    for (const day of [packet.live.arrival, packet.live.departure]) {
      keys.add(`date:${day}`);
      keys.add(`date:${day.slice(5)}`);
    }
    for (const row of packet.live.rows) {
      keys.add(`number:${row.free}`);
      if (row.lowestRate) keys.add(`amount:${row.lowestRate.amount.toFixed(2)}`);
    }
  }
  if (packet.bookingUrl) read(packet.bookingUrl);
  read(packet.person.name);
  read(packet.person.hours);
  read(packet.hotel.name);
  for (const value of Object.values(packet.hotel.contact)) if (value) read(value);
  return keys;
}

/**
 * A figure's text as a problem may repeat it: never payment data, and never a run of 13 digits or more, which may be a
 * mistyped card number (one that fails the Luhn check is no payment data, but still a guest's card).
 */
function shown(text: string): string {
  return findPaymentData(text).length > 0 || text.replace(/\D/g, '').length >= 13 ? '[removed]' : text;
}

/**
 * Checks a model's answer against the packet it was given, before it is sent: every figure in the answer (a time, an
 * amount, a date, a number, a link) must be one the packet holds, however it is written (`7 am` for `7:00`, `2 May`
 * for `2027-05-02`, `+15550100` for `+1 555 0100`). It refuses, one problem each, every figure the packet lacks,
 * payment data anywhere (its text never repeated) and each of the tone's `never` phrases. On a refusal, send nothing
 * of the answer: hand the question over (`answer-refused`). Number words ("two") are not read: the model is told to
 * write every figure in digits.
 */
export function checkAnswer(
  answer: string,
  packet: ConciergePacket,
): { ok: true } | { ok: false; problems: AnswerProblem[] } {
  const known = packetKeys(packet);
  const problems: AnswerProblem[] = findPaymentData(answer).map(() => ({ kind: 'payment', text: '[removed]' }));
  for (const figure of readFigures(answer, { lang: packet.lang, currency: packet.hotel.currency })) {
    if (!known.has(figure.key)) problems.push({ kind: figure.kind, text: shown(figure.text) });
  }
  const normal = normalize(answer);
  for (const phrase of packet.tone.never) {
    if (holds(normal, phrase)) problems.push({ kind: 'phrase', text: phrase });
  }
  return problems.length === 0 ? { ok: true } : { ok: false, problems };
}

/**
 * The handover to record for an answer you send (H6): the packet's own (`payment`, `no-live-source`, `no-match`), or
 * `no-match` when the answer names the person on a packet without one. The model is told to name the person for
 * whatever the facts do not answer, so such an answer has promised the guest a person, and that person must be told.
 * Null when the answer comes from the facts alone. An answer naming the person for another reason ("ask the front
 * desk for a key") is recorded too: a person told once too often, never a guest left waiting.
 */
export function handoverOf(answer: string, packet: ConciergePacket): HandoverReason | null {
  if (packet.handover) return packet.handover;
  return holds(normalize(answer), packet.person.name) ? 'no-match' : null;
}
