/**
 * Payment data in a text (H3), each hit in text order, so a caller can refuse the text or remove the hit. The text is
 * read in its NFKC form (full-width digits, no-break and thin spaces become plain ones) with the digits of every
 * script as ASCII digits (`foldDigits`), and each hit is returned from that form; `removePaymentData` returns the form
 * with every hit replaced.
 * - An IBAN: a country code, two check digits and 11 to 30 letters or digits, in one run or in groups of four split
 *   by a space or a dash, that passes the mod-97 check.
 * - A card number: 13 to 19 digits that start as a card number does (3, 4, 5 or 6, or 2221 to 2720), in one run or in
 *   groups split by spaces, dots, dashes or slashes, that pass the Luhn check. A security code or a date written
 *   after it is not part of the hit. Right after a `+` comes a phone number: its first group is never part of a card,
 *   and a card is looked for in the groups after it.
 * A room number, a booking id starting 7, 8, 9 or 0, a date or a phone number is none of these. It reads a text in
 * linear time and stores nothing.
 */
export function findPaymentData(text: string): string[] {
  return hitsIn(foldDigits(text.normalize('NFKC'))).map((hit) => hit.text);
}

/** The text's NFKC form, its digits folded, with every hit of findPaymentData replaced by `mark`. */
export function removePaymentData(text: string, mark = '[removed]'): string {
  const normal = foldDigits(text.normalize('NFKC'));
  let out = '';
  let at = 0;
  for (const hit of hitsIn(normal)) {
    out += normal.slice(at, hit.index) + mark;
    at = hit.index + hit.text.length;
  }
  return out + normal.slice(at);
}

/**
 * The text with each decimal digit of another script (Arabic-Indic `٤`, Persian `۴`, Devanagari `४`, Thai `๔`, …)
 * written as its ASCII digit, so a number typed on any keyboard is read as one; NFKC leaves these digits as they are.
 */
export function foldDigits(text: string): string {
  return /[^\x00-\x7f]/.test(text) ? text.replace(OTHER_DIGIT, digitOf) : text;
}

const OTHER_DIGIT = /(?![0-9])\p{Nd}/gu;
const DIGIT_VALUES = new Map<string, string>();

/** A digit's value: each script's digits are ten code points in a row, 0 to 9, so it is how many come before it. */
function digitOf(digit: string): string {
  let value = DIGIT_VALUES.get(digit);
  if (value === undefined) {
    const point = digit.codePointAt(0) ?? 0;
    let before = 0;
    while (before < 9 && /\p{Nd}/u.test(String.fromCodePoint(point - before - 1))) before += 1;
    value = String(before);
    DIGIT_VALUES.set(digit, value);
  }
  return value;
}

// a country code and check digits, then one run, or groups of four (the last one shorter) split by a space or a dash
const IBAN_CANDIDATE = /\b[A-Za-z]{2}\d{2}(?:[A-Za-z0-9]{11,30}|(?:[ -][A-Za-z0-9]{4}){2,7}(?:[ -][A-Za-z0-9]{1,4})?)\b/g;
// digits, in groups split by whitespace or by one dot, dash or slash
const DIGIT_RUN = /\d+(?:(?:\s+|[./-])\d+)*/g;

function hitsIn(normal: string): { index: number; text: string }[] {
  const hits: { index: number; text: string }[] = [];
  for (const m of normal.matchAll(IBAN_CANDIDATE)) {
    const tokens = [...m[0].matchAll(/[A-Za-z0-9]+/g)];
    for (let n = tokens.length; n > 0; n--) {
      const compact = tokens.slice(0, n).map((t) => t[0]).join('');
      if (compact.length < 15 || compact.length > 34 || !mod97(compact)) continue;
      const last = tokens[n - 1]!;
      hits.push({ index: m.index, text: m[0].slice(0, last.index + last[0].length) });
      break;
    }
  }
  // an IBAN's digits are not read again as a card: every IBAN blanked in one rebuild (hits in text order, apart)
  let rest = '';
  let at = 0;
  for (const hit of hits) {
    rest += normal.slice(at, hit.index) + '#'.repeat(hit.text.length);
    at = hit.index + hit.text.length;
  }
  rest += normal.slice(at);
  for (const m of rest.matchAll(DIGIT_RUN)) {
    const groups = [...m[0].matchAll(/\d+/g)];
    // after a `+` the first group is a phone number's country code: a card is looked for after it (a run joins groups
    // across spaces and lines, so a card can follow the phone in it), never from it
    let i = rest[m.index - 1] === '+' ? 1 : 0;
    while (i < groups.length) {
      // the longest card starting at group i; a card holds at most 19 digits, so at most 19 groups are joined
      let end = -1;
      let digits = '';
      for (let j = i; j < groups.length; j++) {
        digits += groups[j]![0];
        if (digits.length > 19) break;
        if (digits.length >= 13 && startsAsCard(digits) && luhn(digits)) end = j;
      }
      if (end < 0) {
        i += 1;
        continue;
      }
      const first = groups[i]!;
      const last = groups[end]!;
      hits.push({ index: m.index + first.index, text: m[0].slice(first.index, last.index + last[0].length) });
      i = end + 1;
    }
  }
  return hits.sort((a, b) => a.index - b.index);
}

function startsAsCard(digits: string): boolean {
  const first4 = Number(digits.slice(0, 4));
  return /^[3-6]/.test(digits) || (first4 >= 2221 && first4 <= 2720);
}

function luhn(digits: string): boolean {
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    let d = Number(digits[digits.length - 1 - i]);
    if (i % 2 === 1) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  return sum % 10 === 0;
}

function mod97(compact: string): boolean {
  const moved = (compact.slice(4) + compact.slice(0, 4)).toUpperCase();
  let rest = 0;
  for (const ch of moved) {
    const value = /[A-Z]/.test(ch) ? String(ch.charCodeAt(0) - 55) : ch;
    for (const d of value) rest = (rest * 10 + Number(d)) % 97;
  }
  return rest === 1;
}
