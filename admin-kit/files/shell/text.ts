/** "Refund {count} {things}" with its blanks filled. A blank nobody fills stays visible, so a typo in a label shows. */
export const fill = (text: string, values: Readonly<Record<string, string | number>>): string =>
  text.replace(/\{(\w+)\}/g, (blank, key: string) => String(values[key] ?? blank));

const escape = (word: string): string => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** `word` standing alone in `text`, in any alphabet ("order" is not in "reorder"). */
const standing = (word: string): RegExp => new RegExp(`(?<![\\p{L}\\p{N}])${escape(word)}(?![\\p{L}\\p{N}])`, 'iu');

/**
 * What the button of an action says: the act and how many records it touches.
 * "Refund" on two orders is "Refund 2 orders"; "Cancel order" is "Cancel 2 orders", in any language, because the
 * record's own name is replaced where it stands.
 */
export function actOn(
  label: string,
  count: number,
  names: { one: string; many: string } | null,
  texts: { deskActOn: string; deskActOnLong: string },
): string {
  if (count < 2) return label;
  if (!names) return `${label} (${count})`;
  const things = `${count} ${names.many}`;
  for (const word of [names.many, names.one]) {
    if (standing(word).test(label)) return label.replace(standing(word), () => things);
  }
  const verb = label.charAt(0).toLocaleLowerCase() + label.slice(1);
  return fill(/\s/.test(label.trim()) ? texts.deskActOnLong : texts.deskActOn, { act: label, verb, count, things: names.many });
}
