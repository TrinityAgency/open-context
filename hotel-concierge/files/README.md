# Hotel Concierge

Routes a guest's question to the smallest packet a model may answer it from: the hotel's own FAQ entries, live rows
from its PMS, or the booking link. Whatever the packet cannot answer goes to a person, by name: payment data, a live
question with no live source, a question the hotel's facts do not hold. `conciergeMessages` turns a packet into
provider-neutral model messages, and a question about payment never reaches the model. `checkAnswer` refuses a model's answer
that holds a figure the packet does not: one wrong price, time or date, and the answer is not sent.

Plain TypeScript; no model, no channel, no request, no storage. Your runtime wires the channel (web chat, WhatsApp,
email) and the model of your choice.

## What is in it

| File | |
|---|---|
| `hotel-types.ts` | the hotel's facts (`HotelContext`) and the live and model types (`AvailabilityRow`, `ModelRequest`, …) |
| `words.ts` | `INTENT_WORDS` (en, de) and `IntentWords`: the payment, live and stop words, as data |
| `match.ts` | how a question is read and how a word or a keyword finds it |
| `packet.ts` | `conciergePacket(question, ctx, options)`, `hasPms(ctx)`, `checkConcierge(ctx, words?)` |
| `messages.ts` | `conciergeMessages(packet, question, history?, { words? })`: the system text and the turns, as a `ModelRequest` |
| `figures.ts` | `readFigures(text, { lang, currency? })`: the times, amounts, dates, numbers and links a text holds |
| `answer.ts` | `checkAnswer(answer, packet)`: `{ ok: true }`, or the problems that refuse the answer; `handoverOf(answer, packet)`: the handover to record for an answer you send |
| `payment-data.ts` | `findPaymentData(text)` (card numbers by Luhn, IBANs by mod 97) and `removePaymentData(text)` |

## What it routes, and why

The first that applies wins:

| The question holds | Intent | Source | Handover |
|---|---|---|---|
| a payment word (`card number`, `iban`, `Kartennummer`, …) or payment data (a card number, an IBAN) | `payment` | `person` | `payment` |
| a live word (`how much`, `price`, `rooms available`, `kostet`, `*preis`, `zimmer frei`, …) | `live` | `pms` with the rows you pass, else `booking-link`, else `person` | `no-live-source` when it is `person` |
| words the FAQ answers (a score of 2 or more) | `context` | `context` | none |
| none of these | `unknown` | `person` | `no-match` |

- **Payment first.** A question carrying a card number goes to a person whatever else it asks (H3). Asking how to
  pay ("Can I pay by credit card?") holds no payment data and is routed like any other question.
- **Live, never from the facts.** A price or availability comes from the PMS, or the guest gets the booking link, or a
  person answers (H2). A live packet holds no FAQ entry, so the model has no figure from the facts to repeat.
- **The FAQ.** Each entry scores 2 for each of its keywords (any language) that finds the question, and 1 for each
  word of 3 letters or more, not a stop word, that the question shares with the entry's question in any language. A
  keyword finds a word it equals, or one it starts when it has 4 letters or more (`frühstück` finds
  `Frühstückszeiten`; `car` does not find `card`), so give a keyword of 3 letters or fewer its other forms too (`dog`,
  `dogs`). An entry's own question, asked word for word in any of its languages, scores 2 as well. Entries scoring 2 or
  more go in, best first, ties in FAQ order, at most `maxEntries` (3). Their texts are in the packet's language,
  whatever language the guest asked in.
- **Every gap is named** (H6): `payment`, `no-live-source`, `no-match`, and `answer-refused` for an answer your model
  gave that you decided not to send. An answer that promises the guest a person on a packet without a handover is
  one too: `handoverOf` names it `no-match` (below).

`conciergePacket` throws, naming the field, for a language the hotel does not list (`options.lang`), a language the
word lists do not cover (`words.el`), a context without `tone` or `handover`, and live rows for a hotel without a
PMS (`options.live`). `checkConcierge(ctx)` names the same faults of a context up front, as problems with paths
(`languages.list[2]`, `tone`, `handover`), and also an FAQ text holding an amount (H2: an answer repeating it is
refused) or payment data (H3: every answer from that entry is refused), by its path (`faq[1].answer.de`); run it when
the context loads, and take such a text out of the facts.

## The flow

```ts
import {
  checkAnswer,
  conciergeMessages,
  conciergePacket,
  handoverOf,
  hasPms,
  type ModelMessage,
} from '@/src/modules/hotel-concierge';
// ctx: the HotelContext you loaded with hotel-context
// pms: your adapter guarded by the PMS contract's withContract (hotel-pms-contract)

export async function reply(question: string, lang: string, history: ModelMessage[]) {
  let packet = conciergePacket(question, ctx, { lang });
  if (packet.intent === 'live' && hasPms(ctx)) {
    const stay = await yourStay(question, history); // yours: the dates asked about, or ask the guest
    const rows = await pms.availability(stay);
    packet = conciergePacket(question, ctx, { lang, live: { ...stay, rows } });
  }
  // what the person reads of the question: nothing of a payment question, so no card number travels on (H3)
  const forwarded = packet.intent === 'payment' ? '[removed]' : question;
  const request = conciergeMessages(packet, question, history); // { system, messages }; a payment question is [removed]
  const text = await yourModel(request); // any provider: map system and messages to its API
  const checked = checkAnswer(text, packet);
  if (!checked.ok) {
    await yourHandover('answer-refused', packet.person, forwarded, checked.problems); // send nothing of the answer
    return yourHandoverMessage(packet.person); // yours: who will answer, on which channel, when
  }
  const handover = handoverOf(text, packet); // the packet's, or no-match when the answer promises the person
  if (handover) await yourHandover(handover, packet.person, forwarded); // record it, notify the person
  return text;
}
```

1. **Route** the question: `conciergePacket`.
2. **Read live rows** when the packet is live and the hotel has a PMS: through the PMS contract's guard, never the
   adapter directly. Then route again with `live`.
3. **Build the messages**: `conciergeMessages`, with the conversation so far.
4. **Call your model.**
5. **Check the answer**: `checkAnswer`. A refused answer is never sent, not even in part: the question goes to a
   person as `answer-refused`.
6. **Send the answer, and record any handover**: `handoverOf`. On a handover the model tells the guest who will
   answer, on which channel and when; the model is told to do the same for whatever the facts do not answer, so an
   answer naming the person on a packet without a handover is recorded as `no-match` (an answer that names them for
   another reason is recorded too: a person told once too often, never a guest left waiting). Your runtime records
   it and tells that person, with the question as `forwarded` holds it: `[removed]` for a payment question.

The concierge reads no date from a question: which stay a live question means is your runtime's to find (or to ask).

## The word lists

`INTENT_WORDS` holds English and German, as data (`IntentWords`):

```ts
{ en: { payment: ['card number', 'iban', …], live: ['how much', 'price', …], stop: ['the', 'can', …] }, de: { … } }
```

- A word matches as a whole word or phrase (`kosten` is no part of `kostenlos`); a word written `*preis` matches any
  word containing `preis` (`Zimmerpreis`, `Preisliste`).
- Every text is compared in its NFKC form, in lower case, with punctuation as spaces.
- Every language's payment and live words are matched whatever the guest's language is: a German price question in
  an English conversation is still a price question.
- `stop` (optional) lists function words (`can`, `the`, `kann`, `ich`) that do not count when a question is compared
  with the FAQ's questions, so two shared function words never make a match.
- There is no `credit card` or `kreditkarte` (they would catch asking how to pay), and a live word that would also
  catch a question the FAQ answers is tied to a room or a stay: `rooms available`, not `available` ("Is wifi
  available?"); `charge for`, not `charge` ("charge my car"); `rates`, not `rate` ("exchange rate"); no bare `free`,
  `verfügbar` or `günstig`.

**Adding a language:** give it payment and live words (and stop words, if you can), and pass the whole list:

```ts
import { INTENT_WORDS, checkConcierge, conciergePacket } from '@/src/modules/hotel-concierge';

const words = { ...INTENT_WORDS, el: { payment: ['αριθμός κάρτας', 'iban'], live: ['πόσο κοστίζει', '*τιμ'], stop: [] } };
checkConcierge(ctx, words); // [] once every listed language has its words
const packet = conciergePacket(question, ctx, { lang: 'el', words });
```

## The model's messages

`conciergeMessages(packet, question, history?, { words? })` returns a `ModelRequest`, `{ system, messages }`, for
any provider. The system text is in English and tells the model to:
- answer in the packet's language, only from the facts it lists, and never guess;
- keep the hotel's tone and address form, and never use the tone's `never` phrases;
- write every figure in digits;
- when the facts do not answer, or on a handover, name the person, their channel and their hours (always given);
- never ask for, accept or repeat card data;
- give a booking link as "the live prices are here", and never a price.

It then lists the packet's facts: the entries, the live rows (free rooms and lowest rate per room, and the stay; never
the room's total, the figure a model most easily gives in place of the free rooms), the booking link and the hotel's
contact. The turns are the history, then the question (H3):
- a question routed to `payment`, and every user turn of the history that would route there (payment data, or a
  payment word of `words`, `INTENT_WORDS` by default: pass the same words as to `conciergePacket`), reaches the
  model as `[removed]` alone, so a mistyped card number, its security code and its expiry go with it;
- in every other turn, a card number or an IBAN is replaced by `[removed]`;
- a turn without either passes unchanged.

A card number that fails the Luhn check, in a question with no payment word ("is 4111 1111 1111 1112 ok?"), is not
recognised as payment data and does reach the model: card data, here, is a number that passes the Luhn check.

## Checking an answer

`checkAnswer(answer, packet)` is a second guard behind the routing. It reads the figures of the answer and of the
packet with `readFigures` and compares them by key, so a figure the packet holds passes however it is written:

| The packet holds | The answer may write | Key |
|---|---|---|
| `7:00` | `7 am`, `07:00`, `7.00 Uhr` | `time:420` |
| `10:30` | `10.30`, `10:30 Uhr` | `time:630` |
| `2027-05-02` | `2 May`, `May 2`, `2. Mai`, `2.5.`, `2 May 2027`, and a range: `2–4 May`, `2 to 4 May`, `May 2–4`, `vom 2. bis 4. Mai` | `date:2027-05-02` and `date:05-02` |
| `189 USD` (a live rate) | `$189`, `189 USD`, `189 US dollars` | `amount:189.00` |
| `+1 555 0100` | `+15550100` | `number:15550100` |
| the booking link | the link, with or without a trailing `/` | `link:…` |

What the packet holds: its entries (question and answer), its live rows (free rooms, lowest rate, and the stay's
dates; not the room's total, which the model is never shown), the booking link, the person's name and hours, and the
hotel's name and contact. An amount is held only from a live row (H2): one written into the hotel's facts ("Parking
costs 15 USD a day") is held by no key, so an answer repeating it is refused (`checkConcierge` names such a text).
Numbers, months and the currency's names are read as the packet's language writes them, from the runtime's `Intl`
data (`1.200` is 1200 in German, `1.5` is 1.5 in English), and digits of any script as digits (`٩:٣٠` is 9:30, so a
wrong time in Arabic-Indic digits is refused like any other). A link's own digits are no numbers; an email address and a host without a scheme
(`book.example.com/rooms`, which chat apps make a link) are read as links. A number glued to letters or a slash
(`3rd`, `2km`, `3/4`) keeps its written form as its key, so it passes only where the packet writes it the same way:
`from 3rd May` and `from 3/4` are refused even when the packet holds a 3. Write dates as a day and a month name.

It refuses, one problem per figure, every figure the packet lacks (`{ kind: 'time', text: '7:30' }`), payment data
anywhere (`{ kind: 'payment', text: '[removed]' }`: the data itself is never repeated, nor any run of 13 digits or
more) and each of the tone's `never` phrases (`{ kind: 'phrase', text: 'guaranteed' }`). On a refusal, send nothing
of the answer and hand over.

**The known gaps:**
- Number words are not read, nor times in words. "Two rooms are free" and "breakfast is at noon" (`half past ten`,
  `halb acht`) pass, whatever the packet says. The model's instructions say to write every figure in digits; a model
  that writes words anyway slips past this check, so keep the instruction, and watch the handover rate of
  `answer-refused`.
- A figure is matched by its value, not its role. The room's total is neither shown nor held, so with 3 of 4 suites
  free, "4 suites are free" is refused; but with 3 suites and 4 twins free, "4 suites are free" passes, since the
  packet holds a 4. And an amount is matched without its currency: `189 EUR` passes where the rate is 189 USD. The
  check catches a figure from nowhere, not a figure from the packet put in the wrong place.

## The invariants it keeps

- **H2, no numbers from content.** A live question gets live rows, the booking link or a person, and its packet holds
  no FAQ entry. An answer holding a figure the packet does not hold, or an amount from the facts, is refused before it
  is sent.
- **H3, no card data.** A question with payment data (in any script's digits, after a phone number too), or asking to
  send it, goes to a person and reaches the model as `[removed]` alone, now and in every later turn's history; the
  person is forwarded `[removed]`; an answer holding payment data is refused.
- **H6, an honest gap.** What the packet cannot answer is a named handover, and the model is told to say so;
  `handoverOf` records the handover an answer has promised.

## Peer dependencies

None.
