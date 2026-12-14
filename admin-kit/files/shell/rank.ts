/** How well a line of the palette answers what was typed, and which of its letters did. */
export type Match = { score: number; marks: ReadonlySet<number> };

/** Letter by letter without case and accents, so every index still points into the text as it is shown. */
const plain = (text: string): string => text.split('').map((letter) => letter.normalize('NFD').charAt(0).toLowerCase() || letter).join('');

const isLetter = (letter: string | undefined): boolean => letter !== undefined && /[\p{L}\p{N}]/u.test(letter);
const startsWord = (text: string, index: number): boolean => !isLetter(text[index - 1]);

/** `word` in `text`: at the very start, at the start of a word, inside one, or as first letters ("no" in "New order"). */
function place(word: string, text: string): { score: number; at: number[] } | null {
  const run = (from: number) => [...word].map((_, i) => from + i);
  let inside = -1;
  for (let i = text.indexOf(word); i >= 0; i = text.indexOf(word, i + 1)) {
    if (i === 0) return { score: 100, at: run(0) };
    if (startsWord(text, i)) return { score: 80, at: run(i) };
    if (inside < 0) inside = i;
  }
  // One letter inside a word says nothing.
  if (inside >= 0 && word.length > 1) return { score: 50, at: run(inside) };

  // Letters in order, each the start of a word or right after the one before.
  const at: number[] = [];
  let from = 0;
  for (const letter of word) {
    let i = text.indexOf(letter, from);
    while (i >= 0 && !(startsWord(text, i) || (at.length > 0 && i === (at.at(-1) ?? 0) + 1))) i = text.indexOf(letter, i + 1);
    if (i < 0) break;
    at.push(i);
    from = i + 1;
  }
  if (word.length > 1 && at.length === word.length) return { score: 40, at };

  // A letter or two left out ("custmer"): in order, and close together.
  if (word.length < 4) return null;
  const loose: number[] = [];
  from = 0;
  for (const letter of word) {
    const i = text.indexOf(letter, from);
    if (i < 0) return null;
    loose.push(i);
    from = i + 1;
  }
  const first = loose[0] ?? 0;
  return startsWord(text, first) && (loose.at(-1) ?? 0) - first < word.length + 2 ? { score: 20, at: loose } : null;
}

/** Every typed word must be found: in the title, where its letters are marked, or in the words it is also known by. */
export function rank(typed: string, title: string, also = ''): Match | null {
  const words = plain(typed).split(/\s+/).filter(Boolean);
  const text = plain(title);
  const other = plain(also);
  const marks = new Set<number>();
  let score = 0;
  for (const word of words) {
    const inTitle = place(word, text);
    if (inTitle) {
      score += inTitle.score;
      for (const index of inTitle.at) marks.add(index);
      continue;
    }
    const elsewhere = place(word, other);
    if (!elsewhere || elsewhere.score < 50) return null;
    score += elsewhere.score / 4;
  }
  // Of two that match alike, the shorter one is meant.
  return { score: score - text.length / 10, marks };
}
