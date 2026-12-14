import type { PanelSize } from '../admin-types';

/** How many of the 12 columns a panel asks for, on a wide board and on a tablet. A phone stacks everything. */
const WIDE: Record<PanelSize, number> = { s: 3, m: 4, l: 6, xl: 8, full: 12 };
const MIDDLE: Record<PanelSize, number> = { s: 6, m: 6, l: 12, xl: 12, full: 12 };

/** Fills rows of 12 in the order given; the last panel of a row grows over what is left, so no row has a hole. */
function fill(wishes: readonly number[]): number[] {
  const spans = [...wishes];
  let used = 0;
  spans.forEach((span, i) => {
    if (used + span > 12) {
      spans[i - 1] = (spans[i - 1] ?? 0) + 12 - used;
      used = 0;
    }
    used += span;
  });
  const last = spans.length - 1;
  if (last >= 0) spans[last] = (spans[last] ?? 0) + 12 - used;
  return spans;
}

/** A cell's width, and whether it stands at the left or the right edge of the page, where the page's gutter applies. */
export type Place = { span: number; left: boolean; right: boolean };

function place(spans: readonly number[], columns: number): Place[] {
  let used = 0;
  return spans.map((span) => {
    const left = used % columns === 0;
    used += span;
    return { span, left, right: used % columns === 0 };
  });
}

export const packRows = (sizes: readonly PanelSize[]): { wide: Place[]; middle: Place[] } => ({
  wide: place(fill(sizes.map((size) => WIDE[size])), 12),
  middle: place(fill(sizes.map((size) => MIDDLE[size])), 12),
});

/**
 * The cells of a strip on 60 columns (which 1 to 6 divide): as few rows as fit, as even as they go. A row with fewer
 * cells comes first, so the leading figure gets the room.
 */
export function packStrip(count: number, perRow: number): Place[] {
  const rows = Math.ceil(count / perRow);
  const small = Math.floor(count / rows);
  const large = count - small * rows;
  const spans = Array.from({ length: rows }, (_, r) => small + (r >= rows - large ? 1 : 0)).flatMap((n) => Array.from({ length: n }, () => 60 / n));
  return place(spans, 60);
}
