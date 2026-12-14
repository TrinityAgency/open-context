/** Puts values into a label: say('{n} of {total}', { n: 3, total: 9 }) is "3 of 9". */
export const say = (text: string, values: Readonly<Record<string, string | number>>): string =>
  text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in values ? String(values[key]) : whole));
