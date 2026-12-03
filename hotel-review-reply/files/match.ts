/**
 * How a review and a word list are read: every text in its NFKC form (full-width letters, composed accents), in lower
 * case, with each run of punctuation and spaces turned into one space.
 */
export function normalize(text: string): string {
  return text.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

/** The words of a normalized text. */
export function wordsOf(normal: string): string[] {
  return normal === '' ? [] : normal.split(' ');
}

/**
 * Whether a normalized text holds a word of a list: a word or phrase as a whole (`fire` is no part of `fireplace`),
 * or, written `*wanze`, inside any one word (`Bettwanzen`).
 */
export function holds(normal: string, word: string): boolean {
  if (word.startsWith('*')) {
    const part = normalize(word.slice(1));
    return part !== '' && wordsOf(normal).some((w) => w.includes(part));
  }
  const phrase = normalize(word);
  return phrase !== '' && ` ${normal} `.includes(` ${phrase} `);
}
