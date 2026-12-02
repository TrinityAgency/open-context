/**
 * Currency amounts written into a text: a currency symbol (any, by its Unicode category) or an ISO 4217 code before
 * or after a number, a whole price ending in a dash (`89,- €`), and, given the text's language and the hotel's
 * currency, that currency's names in that language as the runtime spells them (`10 euros`, `15 Euro`, `10 ευρώ`) and
 * its code in any case (`18 eur`). A hotel's texts hold no price (prices come from the booking engine, live), so the
 * check warns about each one it finds. Times, distances, durations, phone numbers and street numbers are not amounts.
 */

/** The text's language and the hotel's currency (ISO 4217), for amounts written in words. */
export type AmountOptions = { lang?: string; currency?: string };

/** The ISO 4217 codes this runtime knows, or any three capitals where it lists none. */
function currencyCodes(): string {
  try {
    const codes = Intl.supportedValuesOf('currency');
    if (codes.length > 0) return codes.join('|');
  } catch {
    // an older runtime without Intl.supportedValuesOf
  }
  return '[A-Z]{3}';
}

const CODES = currencyCodes();
// 1.200,00 · 1,200.00 · 1 200 (no-break spaces) · 89 · 75.50
const NUMBER = String.raw`\d{1,3}(?:[.,  ']\d{3})+(?:[.,]\d{1,2})?|\d+(?:[.,]\d{1,2})?`;
// a whole price may end in a dash: 89,- € · 25.– CHF
const PRICE = String.raw`(?:${NUMBER})(?:[.,][-–])?`;
// between the number and the currency: nothing, a space, a no-break space or a narrow no-break space
const GAP = String.raw`[   ]?`;
// what may stand before the number (€89, USD 120) and after it (89 €, 89 EUR)
const BEFORE = String.raw`\p{Sc}|(?<![\p{L}\p{N}])(?:${CODES})`;
const AFTER = String.raw`\p{Sc}|(?:${CODES})(?![\p{L}\p{N}])`;
const AMOUNT = new RegExp(
  String.raw`(?:${BEFORE})${GAP}${PRICE}(?!\p{N})|(?<![\p{N}.,])${PRICE}${GAP}(?:${AFTER})`,
  'gu',
);

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const WORDS = new Map<string, RegExp | null>();

/**
 * An amount in words for one language and currency: the currency's display name, the name a price of two takes (the
 * plural), the last word of each (`US dollars` → `dollars`) and the code, in any case. Null where the runtime knows
 * neither the language nor the currency.
 */
function wordsPattern(lang: string, currency: string): RegExp | null {
  const key = `${lang}|${currency}`;
  if (WORDS.has(key)) return WORDS.get(key) ?? null;
  let pattern: RegExp | null = null;
  try {
    const names = new Set<string>([currency]);
    const display = new Intl.DisplayNames([lang], { type: 'currency' }).of(currency);
    const plural = new Intl.NumberFormat(lang, { style: 'currency', currency, currencyDisplay: 'name' })
      .formatToParts(2)
      .find((part) => part.type === 'currency')?.value;
    for (const name of [display, plural]) {
      if (!name) continue;
      names.add(name);
      const last = name.split(/[\s -]+/).pop();
      if (last && last.length >= 3) names.add(last);
    }
    const alternatives = [...names].sort((a, b) => b.length - a.length).map(escape).join('|');
    pattern = new RegExp(String.raw`(?<![\p{N}.,])${PRICE}${GAP}(?:${alternatives})(?![\p{L}\p{N}])`, 'giu');
  } catch {
    pattern = null;
  }
  WORDS.set(key, pattern);
  return pattern;
}

/** Each currency amount in a text, as written, in reading order. */
export function findAmounts(text: string, options: AmountOptions = {}): string[] {
  const hits = [...text.matchAll(AMOUNT)].map((m) => ({ at: m.index ?? 0, value: m[0] }));
  const words = options.lang && options.currency ? wordsPattern(options.lang, options.currency) : null;
  if (words) hits.push(...[...text.matchAll(words)].map((m) => ({ at: m.index ?? 0, value: m[0] })));
  hits.sort((a, b) => a.at - b.at);
  const found: string[] = [];
  let end = -1;
  for (const hit of hits) {
    if (hit.at < end) continue; // the same amount found by both patterns
    found.push(hit.value);
    end = hit.at + hit.value.length;
  }
  return found;
}
