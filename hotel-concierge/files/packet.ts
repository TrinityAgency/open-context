import type {
  AvailabilityRow,
  ChannelKind,
  FaqEntry,
  HandoverReason,
  HotelContext,
  IsoDate,
  LanguageTag,
  Localized,
} from './hotel-types';
import { readFigures } from './figures';
import { holdsAny, keywordFinds, normalize, wordsOf } from './match';
import { findPaymentData } from './payment-data';
import { INTENT_WORDS, type IntentWords } from './words';

/** Live rows for a stay, read by the consumer through the PMS contract's guard, for a live question. */
export type LiveInput = { arrival: IsoDate; departure: IsoDate; rows: AvailabilityRow[] };

/**
 * Everything a model may answer one question from, and nothing more: the routing (intent and source), the fewest
 * FAQ entries that answer it or the live rows and booking link, the handover and its reason, the person a handover
 * goes to, the hotel's name and contact, and its tone. Texts are in the packet's language.
 */
export type ConciergePacket = {
  lang: LanguageTag;
  intent: 'context' | 'live' | 'payment' | 'unknown';
  source: 'context' | 'pms' | 'booking-link' | 'person';
  entries: { id: string; question: string; answer: string }[];
  live: LiveInput | null;
  bookingUrl: string | null;
  handover: HandoverReason | null;
  person: { name: string; channel: ChannelKind | 'dashboard'; hours: string };
  hotel: { name: string; currency: string; contact: { email: string; phone?: string; whatsapp?: string } };
  tone: { address: 'formal' | 'informal' | 'first-name'; style: string; never: string[] };
};

/** Whether the hotel's PMS can answer live: a system of kind `pms` with an api and an adapter. */
export function hasPms(ctx: HotelContext): boolean {
  return (ctx.systems ?? []).some(
    (system) => system.kind === 'pms' && system.api && typeof system.adapter === 'string' && system.adapter.trim() !== '',
  );
}

/** A language's words when it has payment and live words, else undefined. */
function wordsFor(words: IntentWords, lang: LanguageTag): IntentWords[LanguageTag] | undefined {
  const own = Object.hasOwn(words, lang) ? words[lang] : undefined;
  return own && own.payment.length > 0 && own.live.length > 0 ? own : undefined;
}

/**
 * What the concierge needs of a context that `hotel-context` has checked: intent words for every language it lists
 * (`languages.list[n]`), its tone and a person to hand over to; and FAQ texts without an amount (H2: an answer
 * repeating it is refused) or payment data (H3: every answer is refused), named by path (`faq[1].answer.de`). Empty
 * when it can route in every language and answer from every entry.
 */
export function checkConcierge(ctx: HotelContext, words: IntentWords = INTENT_WORDS): { path: string; message: string }[] {
  const problems: { path: string; message: string }[] = [];
  ctx.languages.list.forEach((lang, i) => {
    if (!wordsFor(words, lang)) {
      problems.push({ path: `languages.list[${i}]`, message: `no intent words for ${lang}: give words.${lang} its payment and live words` });
    }
  });
  if (!ctx.tone) problems.push({ path: 'tone', message: "missing: the concierge answers in the hotel's tone (address, style, never)" });
  if (!ctx.handover) problems.push({ path: 'handover', message: 'missing: the concierge hands over to a person (name, channel, hours)' });
  ctx.faq.forEach((entry, i) => {
    for (const part of ['question', 'answer'] as const) {
      for (const [lang, text] of Object.entries(entry[part])) {
        const path = `faq[${i}].${part}.${lang}`;
        const amount = readFigures(text, { lang, currency: ctx.hotel.currency }).find((figure) => figure.kind === 'amount');
        if (amount) problems.push({ path, message: `holds an amount (${amount.text}): prices come live, never from the facts (H2)` });
        if (findPaymentData(text).length > 0) {
          problems.push({ path, message: 'holds payment data (a card number or an IBAN), which every answer is refused for (H3)' });
        }
      }
    }
  });
  return problems;
}

/** A localized text in `lang`, or an error naming its path. */
function textIn(value: Localized, lang: LanguageTag, path: string): string {
  const text = Object.hasOwn(value, lang) ? value[lang] : undefined;
  if (typeof text !== 'string' || text.trim() === '') throw new Error(`${path}.${lang}: missing (check the context first)`);
  return text;
}

/**
 * An FAQ entry's score for a question: 2 when it is the entry's own question in any language (after normalizing), 2
 * for each keyword (any language) that finds it, and 1 for each word of 3 letters or more, not a stop word, that the
 * question shares with the entry's question in any language.
 */
function score(entry: FaqEntry, normal: string, stop: ReadonlySet<string>): number {
  // the entry's own question, asked word for word in any language, finds it whatever its keywords are
  let points = Object.values(entry.question).some((q) => normalize(q) === normal) ? 2 : 0;
  const keywords = new Set(Object.values(entry.keywords).flat().map(normalize));
  for (const keyword of keywords) if (keywordFinds(normal, keyword)) points += 2;
  const theirs = new Set(Object.values(entry.question).flatMap((q) => wordsOf(normalize(q))));
  for (const word of new Set(wordsOf(normal))) {
    if ([...word].length >= 3 && !stop.has(word) && theirs.has(word)) points += 1;
  }
  return points;
}

/**
 * Routes a guest's question to the smallest packet a model may answer from. The first that applies wins:
 * 1. payment words or payment data (a card number, an IBAN) → a person (`payment`), with nothing in the packet;
 * 2. live words → the PMS rows in `options.live` (when the hotel has a PMS), else the booking link, else a person
 *    (`no-live-source`); a live packet holds no FAQ entry, so no figure comes from the facts;
 * 3. the FAQ entries scoring 2 or more, best first (ties in FAQ order), at most `maxEntries` (3) → `context`; none → a
 *    person (`no-match`).
 * Throws, naming the field, for a language the hotel does not list or the words do not cover, a context without a
 * tone or a handover, and live rows for a hotel without a PMS.
 */
export function conciergePacket(
  question: string,
  ctx: HotelContext,
  options: { lang: LanguageTag; live?: LiveInput; words?: IntentWords; maxEntries?: number },
): ConciergePacket {
  const { lang } = options;
  const words = options.words ?? INTENT_WORDS;
  const maxEntries = options.maxEntries ?? 3;
  if (!ctx.languages.list.includes(lang)) throw new Error(`options.lang: ${lang} is not one of the hotel's languages (languages.list)`);
  if (!wordsFor(words, lang)) throw new Error(`words.${lang}: no intent words for ${lang}; give it payment and live words`);
  if (!Number.isInteger(maxEntries) || maxEntries < 1) throw new Error('options.maxEntries: a whole number of 1 or more');
  const { tone, handover } = ctx;
  if (!tone) throw new Error("tone: missing; the concierge answers in the hotel's tone");
  if (!handover) throw new Error('handover: missing; the concierge hands over to a person');
  const pms = hasPms(ctx);
  if (options.live !== undefined && !pms) {
    throw new Error('options.live: rows given, but the context lists no PMS with an api and an adapter (systems)');
  }

  const { email, phone, whatsapp } = ctx.hotel.contact;
  const base: ConciergePacket = {
    lang,
    intent: 'unknown',
    source: 'person',
    entries: [],
    live: null,
    bookingUrl: null,
    handover: null,
    person: { name: handover.name, channel: handover.channel, hours: textIn(handover.hours, lang, 'handover.hours') },
    hotel: {
      name: ctx.hotel.name,
      currency: ctx.hotel.currency,
      contact: { email, ...(phone ? { phone } : {}), ...(whatsapp ? { whatsapp } : {}) },
    },
    tone: { address: tone.address, style: textIn(tone.style, lang, 'tone.style'), never: [...(tone.never[lang] ?? [])] },
  };

  const normal = normalize(question);
  const lists = Object.values(words);
  const payment = findPaymentData(question).length > 0 || lists.some((list) => holdsAny(normal, list.payment));
  const live = lists.some((list) => holdsAny(normal, list.live));
  const intent: 'payment' | 'live' | 'context' = payment ? 'payment' : live ? 'live' : 'context';

  if (intent === 'payment') return { ...base, intent, handover: 'payment' };
  if (intent === 'live') {
    const bookingUrl = ctx.booking.engine?.url ?? null;
    if (options.live !== undefined && pms) return { ...base, intent, source: 'pms', live: copyLive(options.live), bookingUrl };
    if (bookingUrl !== null) return { ...base, intent, source: 'booking-link', bookingUrl };
    return { ...base, intent, handover: 'no-live-source' };
  }

  const stop = new Set(lists.flatMap((list) => (list.stop ?? []).map(normalize)));
  const entries = ctx.faq
    .map((entry, index) => ({ entry, index, points: score(entry, normal, stop) }))
    .filter((hit) => hit.points >= 2)
    .sort((a, b) => b.points - a.points || a.index - b.index)
    .slice(0, maxEntries)
    .map(({ entry, index }) => ({
      id: entry.id,
      question: textIn(entry.question, lang, `faq[${index}].question`),
      answer: textIn(entry.answer, lang, `faq[${index}].answer`),
    }));
  if (entries.length === 0) return { ...base, handover: 'no-match' };
  return { ...base, intent: 'context', source: 'context', entries };
}

function copyLive(live: LiveInput): LiveInput {
  return {
    arrival: live.arrival,
    departure: live.departure,
    rows: live.rows.map((row) => ({ ...row, lowestRate: row.lowestRate ? { ...row.lowestRate } : null })),
  };
}
