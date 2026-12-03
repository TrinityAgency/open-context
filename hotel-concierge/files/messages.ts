import type { ChannelKind, HandoverReason, ModelMessage, ModelRequest } from './hotel-types';
import { holdsAny, normalize } from './match';
import type { ConciergePacket } from './packet';
import { findPaymentData, removePaymentData } from './payment-data';
import { INTENT_WORDS, type IntentWords } from './words';

const ADDRESS: Record<ConciergePacket['tone']['address'], string> = {
  formal: 'Address the guest formally.',
  informal: 'Address the guest informally.',
  'first-name': 'Address the guest by first name, informally.',
};

const REASONS: Record<HandoverReason, string> = {
  payment: "it concerns payment or card data, which only a person handles, on the payment provider's own pages",
  'no-live-source': 'it needs live prices or availability, and no live source is connected',
  'no-match': "the hotel's facts do not hold the answer",
  'answer-refused': "an answer could not be given from the hotel's facts alone",
};

const CHANNELS: Record<ChannelKind | 'dashboard', string> = {
  whatsapp: 'on WhatsApp',
  web: 'in the web chat',
  email: 'by email',
  phone: 'by phone',
  dashboard: 'here, in this conversation',
};

/** A language tag with its English name where the runtime knows one: `de (German)`. */
function languageName(lang: string): string {
  try {
    const name = new Intl.DisplayNames(['en'], { type: 'language' }).of(lang);
    return name && name !== lang ? `${lang} (${name})` : lang;
  } catch {
    return lang;
  }
}

/** A text without payment data; a text that holds none is returned as it is. */
function clean(text: string): string {
  return findPaymentData(text).length > 0 ? removePaymentData(text) : text;
}

/** Whether a guest's text would route to payment: payment data, or a payment word of any language. */
function aboutPayment(text: string, words: IntentWords): boolean {
  if (findPaymentData(text).length > 0) return true;
  const normal = normalize(text);
  return Object.values(words).some((list) => holdsAny(normal, list.payment));
}

/** The system text: the rules in English, then the packet's facts, then the handover, if any. */
function systemText(packet: ConciergePacket): string {
  const lines = [
    `You are the concierge of ${packet.hotel.name}. Answer the guest in ${languageName(packet.lang)}.`,
    '',
    'Rules:',
    '- Answer only from the facts below. When they do not hold the answer, say so and hand over to a person; never guess and never add a fact of your own.',
    `- Tone: ${packet.tone.style} ${ADDRESS[packet.tone.address]}`,
  ];
  if (packet.tone.never.length > 0) {
    lines.push(`- Never use these words or phrases: ${packet.tone.never.map((phrase) => `"${phrase}"`).join(', ')}.`);
  }
  lines.push(
    '- Write every figure in digits: times, dates, amounts and counts.',
    "- Never ask for, accept or repeat a card number, a security code, bank details or any other payment data. Payment runs on the payment provider's own pages.",
    '- A booking link is where the live prices are: give it as "the live prices are here", and never state a price yourself.',
    `- When the facts do not answer the question, or on a handover, tell the guest that ${packet.person.name} will answer ${CHANNELS[packet.person.channel]}, ${packet.person.hours}.`,
    '',
    'Facts:',
  );
  const facts: string[] = [];
  for (const entry of packet.entries) facts.push(`Q: ${entry.question}`, `A: ${entry.answer}`);
  if (packet.live) {
    facts.push(`Live availability from the hotel's PMS, ${packet.live.arrival} to ${packet.live.departure}:`);
    for (const row of packet.live.rows) {
      const rate = row.lowestRate ? `lowest rate ${row.lowestRate.amount} ${row.lowestRate.currency} a night` : 'no rate given';
      // the room's total is left out: beside the free rooms it is the figure a model most easily gives in their place
      facts.push(`- ${row.roomId}: ${row.free} free, ${rate}`);
    }
  }
  if (packet.bookingUrl) facts.push(`Booking link (the live prices are here): ${packet.bookingUrl}`);
  if (facts.length === 0) facts.push('None for this question.');
  lines.push(...facts);
  const { email, phone, whatsapp } = packet.hotel.contact;
  const contact = [`email ${email}`, phone ? `phone ${phone}` : '', whatsapp ? `WhatsApp ${whatsapp}` : ''].filter(Boolean);
  lines.push(`Hotel contact: ${contact.join(', ')}.`);
  if (packet.handover) {
    const { name, channel, hours } = packet.person;
    lines.push(
      '',
      `Handover: this question goes to a person, because ${REASONS[packet.handover]}. Tell the guest that ${name} will answer ${CHANNELS[channel]}, ${hours}, and answer nothing else of it yourself.`,
    );
  }
  return lines.join('\n');
}

/**
 * A provider-neutral request for the model: the system text (English rules for answering in the packet's language
 * from the packet alone) and the turns, ending with the question. A question routed to payment, and every user turn
 * of the history that would route to payment (payment data, or a payment word of `options.words`), reaches the model
 * as `[removed]` alone, so a mistyped card number, its security code and its expiry go nowhere (H3). Payment data is
 * replaced by `[removed]` in every other turn; a turn without any passes unchanged.
 */
export function conciergeMessages(
  packet: ConciergePacket,
  question: string,
  history: ModelMessage[] = [],
  options: { words?: IntentWords } = {},
): ModelRequest {
  const words = options.words ?? INTENT_WORDS;
  const messages: ModelMessage[] = history.map((turn) => ({
    role: turn.role,
    content: turn.role === 'user' && aboutPayment(turn.content, words) ? '[removed]' : clean(turn.content),
  }));
  const payment = packet.intent === 'payment' || aboutPayment(question, words);
  messages.push({ role: 'user', content: payment ? '[removed]' : clean(question) });
  return { system: systemText(packet), messages };
}
