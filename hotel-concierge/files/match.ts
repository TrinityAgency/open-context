/**
 * How the concierge reads a question, a word list and the FAQ: every text in its NFKC form (full-width letters,
 * composed accents), in lower case, with each run of punctuation and spaces turned into one space.
 */
export function normalize(text: string): string {
  return text.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

/** The words of a normalized text. */
export function wordsOf(normal: string): string[] {
  return normal === '' ? [] : normal.split(' ');
}

/**
 * Whether a normalized text holds an intent word: a word or phrase as a whole (`kosten` is no part of `kostenlos`),
 * or, written `*preis`, inside any one word (`Zimmerpreis`).
 */
export function holds(normal: string, word: string): boolean {
  if (word.startsWith('*')) {
    const part = normalize(word.slice(1));
    return part !== '' && wordsOf(normal).some((w) => w.includes(part));
  }
  const phrase = normalize(word);
  return phrase !== '' && ` ${normal} `.includes(` ${phrase} `);
}

/** Whether a normalized text holds any of the words. */
export function holdsAny(normal: string, words: readonly string[]): boolean {
  return words.some((word) => holds(normal, word));
}

/** A keyword shorter than this finds only an equal word, so `car` does not find `card`. */
const PREFIX_MIN = 4;

/**
 * Whether an FAQ keyword (normalized) finds a question (normalized): a phrase that appears in it, a word equal to one
 * of its words, or a word of 4 letters or more that starts one (`frühstück` finds `frühstückszeiten`).
 */
export function keywordFinds(normal: string, keyword: string): boolean {
  if (keyword === '') return false;
  if (keyword.includes(' ')) return ` ${normal} `.includes(` ${keyword} `);
  const long = [...keyword].length >= PREFIX_MIN;
  return wordsOf(normal).some((w) => w === keyword || (long && w.startsWith(keyword)));
}
