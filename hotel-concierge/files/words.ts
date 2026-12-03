import type { LanguageTag } from './hotel-types';

/**
 * The words that route a question, per language, as data:
 * - `payment`: card or bank data; the question goes to a person (H3);
 * - `live`: a price or availability; the answer comes live from the hotel's systems, or not at all (H2);
 * - `stop` (optional): function words that do not count when a question is compared with the FAQ's questions.
 *
 * A word matches as a whole word or phrase; a word written `*preis` matches any word containing `preis`. Words are
 * compared after NFKC, lower case and punctuation turned into spaces, and every language's payment and live words
 * are matched whatever the guest's language is.
 */
export type IntentWords = Record<LanguageTag, { payment: string[]; live: string[]; stop?: string[] }>;

/**
 * English and German. Asking how to pay ("Can I pay by credit card?") is no payment data, so there is no bare
 * `credit card` or `kreditkarte`. A word that also asks about something the FAQ answers is tied to a room or a stay:
 * there is no bare `free` ("free wifi"), `available` ("Is wifi available?"), `charge` ("charge my car"), `rate`
 * ("exchange rate"), `verfügbar` or `günstig` ("günstig gelegen").
 */
export const INTENT_WORDS: IntentWords = {
  en: {
    payment: [
      'card number', 'card details', 'card data', 'cvv', 'cvc', 'security code', 'iban', 'bank details',
      'account number', 'sort code', 'routing number',
    ],
    live: [
      'how much', 'price', 'prices', 'pricing', 'cost', 'costs', 'charges', 'charge for', 'extra charge', 'surcharge',
      'pay extra',
      'fee', 'fees', 'rates', 'rate for', 'room rate', 'nightly rate', 'tariff', 'expensive', 'cheap', 'availability',
      'room available', 'rooms available', 'available room', 'available rooms', 'suite available', 'suites available',
      'vacancy', 'vacancies', 'room free', 'rooms free', 'free room', 'free rooms', 'fully booked', 'sold out',
    ],
    stop: [
      'about', 'and', 'any', 'are', 'can', 'could', 'does', 'for', 'from', 'have', 'here', 'hotel', 'how', 'may',
      'not', 'our', 'please', 'that', 'the', 'there', 'this', 'what', 'when', 'where', 'which', 'who', 'why', 'will',
      'with', 'would', 'you', 'your',
    ],
  },
  de: {
    payment: [
      '*kartennummer', '*kartendaten', 'prüfnummer', 'prüfziffer', 'sicherheitscode', 'cvv', 'cvc', 'iban',
      'bankdaten', 'bankverbindung', 'kontonummer', 'kontodaten',
    ],
    live: [
      'kostet', 'kosten', 'kostenpflichtig', '*preis', '*gebühr', '*zuschlag', 'tarif', 'tarife', 'teuer', 'verfügbarkeit',
      'zimmer verfügbar', 'verfügbare zimmer', 'suite verfügbar', 'zimmer frei', 'noch frei', 'noch platz', 'ausgebucht',
    ],
    stop: [
      'aber', 'als', 'auch', 'auf', 'aus', 'bei', 'bin', 'bis', 'das', 'dem', 'den', 'der', 'des', 'die', 'ein',
      'eine', 'einem', 'einen', 'einer', 'für', 'gibt', 'habe', 'haben', 'habt', 'hat', 'hotel', 'ich', 'ihr', 'ihnen',
      'ist', 'kann', 'können', 'könnt', 'man', 'mein', 'meine', 'mit', 'nicht', 'noch', 'oder', 'sie', 'sind', 'und',
      'uns', 'von', 'vor', 'was', 'wann', 'wer', 'wie', 'wir', 'zum', 'zur',
    ],
  },
};
