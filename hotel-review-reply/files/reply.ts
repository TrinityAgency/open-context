import { readFigures } from './figures';
import type { HotelContext, Review } from './hotel-types';
import { holds, normalize, wordsOf } from './match';
import { findPaymentData } from './payment-data';

/**
 * Why a reply is refused: the author's name, an email address, a phone number, a link, payment data, a figure the
 * review does not hold, or one of the tone's `never` phrases. `text` is what was found, and never more: one word of
 * the name, the address, the link, the number as written; any of them holding payment data or a run of 13 digits or
 * more reads `[removed]`.
 */
export type ReplyProblem = { kind: 'name' | 'email' | 'phone' | 'link' | 'payment' | 'number' | 'phrase'; text: string };

/** A name, or a text it is looked for in: NFKC, lower case, accents dropped, punctuation and spaces as one space. */
function foldName(text: string): string {
  return text.normalize('NFKC').toLowerCase().normalize('NFD').replace(/\p{M}+/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

/** The words of an author's name a reply must not hold, as written: each with 2 letters or more (no initial, no year). */
function nameWords(author: string | null): string[] {
  if (author === null) return [];
  const words = author.normalize('NFKC').split(/[^\p{L}\p{M}\p{N}]+/u);
  return [...new Set(words.filter((word) => (word.match(/\p{L}/gu) ?? []).length >= 2))];
}

/** A figure's text as a problem may repeat it: never payment data, never a run of 13 digits or more. */
function shown(text: string): string {
  return findPaymentData(text).length > 0 || text.replace(/\D/g, '').length >= 13 ? '[removed]' : text;
}

/**
 * Checks a model's draft reply to a review before a person sees it for approval. It refuses, one problem each:
 * - payment data anywhere (never repeated);
 * - a word of the author's name (any case, with or without its accents; the hotel's own name does not count);
 * - an email address, a link (with or without its scheme) and a phone-like run (7 digits or more), whoever's they
 *   are: a public reply that points somewhere is written by a person;
 * - a figure the review does not hold: a number, an amount, a date or a time that neither the review's title and
 *   text, its rating and scale, nor the hotel's name holds, however it is written (`3 May` is a date, not the 3 of
 *   "3 nights"; `3rd` and `3/4` keep their written form);
 * - each of the tone's `never` phrases in the review's language.
 * A link's own digits are no numbers of their own. Number words ("two") are not read.
 */
export function checkReply(
  reply: string,
  review: Review,
  ctx: HotelContext,
): { ok: true } | { ok: false; problems: ReplyProblem[] } {
  const problems: ReplyProblem[] = findPaymentData(reply).map(() => ({ kind: 'payment', text: '[removed]' }));

  // the reply's words, except those of each place it names the hotel
  const words = wordsOf(foldName(reply));
  const hotel = wordsOf(foldName(ctx.hotel.name));
  const said = new Set<string>();
  for (let i = 0; i < words.length; ) {
    if (hotel.length > 0 && hotel.every((word, j) => words[i + j] === word)) {
      i += hotel.length;
    } else {
      said.add(words[i] ?? '');
      i += 1;
    }
  }
  for (const word of nameWords(review.author)) {
    if (said.has(foldName(word))) problems.push({ kind: 'name', text: word });
  }

  const options = { lang: review.lang, currency: ctx.hotel.currency };
  const known = new Set<string>();
  for (const text of [review.title ?? '', review.text, ctx.hotel.name]) {
    for (const figure of readFigures(text, options)) known.add(figure.key);
  }
  if (review.rating !== null) {
    known.add(`number:${review.rating}`);
    known.add(`number:${review.scale}`);
  }
  for (const figure of readFigures(reply, options)) {
    if (figure.kind === 'link') {
      problems.push({ kind: figure.text.includes('@') ? 'email' : 'link', text: shown(figure.text) });
    } else if (figure.kind === 'number' && figure.text.replace(/\D/g, '').length >= 7) {
      problems.push({ kind: 'phone', text: shown(figure.text) });
    } else if (!known.has(figure.key)) {
      problems.push({ kind: 'number', text: shown(figure.text) });
    }
  }

  const never = ctx.tone && Object.hasOwn(ctx.tone.never, review.lang) ? (ctx.tone.never[review.lang] ?? []) : [];
  const normal = normalize(reply);
  for (const phrase of never) {
    if (holds(normal, phrase)) problems.push({ kind: 'phrase', text: phrase });
  }
  return problems.length === 0 ? { ok: true } : { ok: false, problems };
}
