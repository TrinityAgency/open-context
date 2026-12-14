'use client';

import type { NumberFormat } from '../admin-types';
import { useAdmin } from '../ui/context';
import { pickLabels, shortIsExact, textWidth } from './scale';
import { useShort } from './use-short';

const DAY = /^\d{4}-\d{2}-\d{2}/;
const MONTH = /^\d{4}-\d{2}$/;

export type Names = { short: string[]; long: string[]; /** Dates: some may be left out, the eye fills them in. */ time: boolean; /** Many days: the first of each month stands for them. */ months: { index: number; text: string }[] };

/** Axis labels as people read them: "2026-06-15" and "2026-06" become dates, anything else stays as the module wrote it. */
export function useNames(labels: readonly string[]): Names {
  const { format, frame } = useAdmin();
  const month = new Intl.DateTimeFormat(frame.locale, { month: 'short', timeZone: 'UTC' });
  const time = labels.length > 0 && labels.every((l) => DAY.test(l) || MONTH.test(l));
  if (!time) return { short: [...labels], long: [...labels], time, months: [] };
  const many = labels.length > 100;
  return {
    time,
    months: many ? labels.flatMap((l, index) => (l.slice(8, 10) === '01' ? [{ index, text: month.format(new Date(`${l.slice(0, 10)}T12:00:00Z`)) }] : [])) : [],
    short: labels.map((l) => (MONTH.test(l) ? month.format(new Date(`${l}-15T12:00:00Z`)) : format.dateShort(l))),
    long: labels.map((l) => (MONTH.test(l) ? format.month(l) : format.date(l))),
  };
}

/** The words beside the grid lines: the short form where it is exact ("€1.2K"), the whole figure where it is not. */
export function useTickText(values: readonly number[], numbers: NumberFormat): string[] {
  const { format, frame } = useAdmin();
  const brief = useShort();
  const digits = new Intl.NumberFormat(frame.locale, { style: 'currency', currency: frame.currency }).resolvedOptions().maximumFractionDigits ?? 2;
  const units = numbers === 'money' ? values.map((v) => v / 10 ** digits) : values;
  const short = shortIsExact(units) && !(numbers === 'money' && units.some((u) => !Number.isInteger(u)));
  return values.map((v) => (short ? brief(v, numbers) : format.figure(v, numbers)));
}

/** Hairlines across the plot, the zero line stronger, the figures in the margin. */
export function Grid({ values, texts, y, left, right }: { values: readonly number[]; texts: readonly string[]; y: (v: number) => number; left: number; right: number }) {
  return (
    <g>
      {values.map((v, i) => (
        <g key={v}>
          <path d={`M${left} ${Math.round(y(v)) + 0.5}H${right}`} strokeWidth="1" style={{ stroke: v === 0 ? 'var(--adm-line-strong)' : 'var(--adm-line)' }} />
          <text x={left - 8} y={y(v) + 4} textAnchor="end" fontSize="11" className="fill-adm-muted" suppressHydrationWarning>{texts[i]}</text>
        </g>
      ))}
    </g>
  );
}

/** The names along the bottom, as many as fit. `x` is the middle of a value. */
export function Along({ names, x, left, width, height, room }: { names: Names; x: (index: number) => number; left: number; width: number; height: number; room: number }) {
  const all = names.months.length > 1 ? names.months : names.short.map((text, index) => ({ index, text }));
  const widest = Math.max(...all.map(({ text }) => textWidth(text)));
  // Where all of them fit they may stand close; where some are left out the others need air to be read as steps.
  const close = all.length * (widest + 8) <= room;
  return pickLabels(all.length, room, widest + (close ? 8 : 22)).map((i) => {
    const { index, text } = all[i] ?? { index: 0, text: '' };
    const middle = x(index);
    const half = textWidth(text) / 2;
    // The first and the last one stay inside the box instead of being cut.
    const anchor = middle + half > width ? 'end' : middle - half < Math.min(0, left) ? 'start' : 'middle';
    return <text key={index} x={anchor === 'end' ? width : anchor === 'start' ? 0 : middle} y={height - 5} textAnchor={anchor} fontSize="11" className="fill-adm-muted">{text}</text>;
  });
}
