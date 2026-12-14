'use client';

import { useId, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';

import { useAdmin } from '../ui/context';
import { useSize, type Size } from './use-size';

export const SERIES = ['var(--adm-series-1)', 'var(--adm-series-2)', 'var(--adm-series-3)', 'var(--adm-series-4)', 'var(--adm-series-5)'] as const;

export const seriesColor = (index: number): string => SERIES[index % SERIES.length] ?? SERIES[0];

/** Lines differ in their stroke too, so they can be told apart without seeing the colour. */
const DASHES = [undefined, undefined, '5 3', '1.5 3', '9 3'];
export const seriesDash = (index: number): string | undefined => DASHES[index % DASHES.length];

export type TipRow = { label: string; value: string; color?: string; dash?: string };
/** `y` only where the cursor moves downwards too; otherwise the tooltip keeps to the top. */
export type TipText = { x: number; y?: number; title: string; rows: TipRow[] };

/**
 * The box every drawn chart sits in. It measures itself, moves one cursor over the values by pointer, touch and arrow
 * keys, shows them in a tooltip and reads them out. To a screen reader it is a slider over the values; the same values
 * stand in a table beside it (DataTable).
 */
export function Plot({ title, count, minHeight, guess, indexAt, keyTo, tip, children }: {
  title: string;
  count: number;
  minHeight: number;
  guess: number;
  indexAt: (x: number, y: number, size: Size) => number;
  /** Where an arrow key leads; one step back or forward when left out. */
  keyTo?: (from: number, key: string) => number;
  tip: (index: number, size: Size) => TipText;
  children: (size: Size, at: number | null) => ReactNode;
}) {
  const { labels } = useAdmin();
  const [ref, size] = useSize({ width: guess, height: minHeight });
  const [cursor, setCursor] = useState<number | null>(null);
  const hint = useId();
  const last = count - 1;
  const at = cursor !== null && cursor <= last ? cursor : null;

  const point = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const index = indexAt(event.clientX - box.left, event.clientY - box.top, size);
    setCursor(Math.min(last, Math.max(0, index)));
  };
  const key = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const from = at ?? last;
    let to: number;
    if (event.key === 'Home') to = 0;
    else if (event.key === 'End') to = last;
    else if (event.key === 'Escape' && at !== null) return setCursor(null);
    else if (!event.key.startsWith('Arrow')) return;
    else if (keyTo) to = keyTo(from, event.key);
    else to = from + (event.key === 'ArrowRight' || event.key === 'ArrowUp' ? 1 : -1);
    event.preventDefault();
    setCursor(Math.min(last, Math.max(0, to)));
  };

  const words = tip(at ?? last, size);
  const shown = at === null ? null : tip(at, size);
  return (
    <div className="relative flex min-h-0 flex-1" style={{ minHeight }}>
      <div
        ref={ref}
        role="slider"
        tabIndex={0}
        aria-label={title}
        aria-describedby={hint}
        aria-valuemin={0}
        aria-valuemax={Math.max(1, last)}
        aria-valuenow={at ?? last}
        aria-valuetext={`${words.title}: ${words.rows.map((row) => (row.label ? `${row.label} ${row.value}` : row.value)).join(', ')}`}
        className="absolute inset-0 cursor-crosshair touch-pan-y select-none"
        onPointerDown={point}
        onPointerMove={point}
        // A finger that lifts leaves the values standing; a tap elsewhere clears them (blur).
        onPointerLeave={(event) => event.pointerType === 'mouse' && setCursor(null)}
        onFocus={(event) => event.currentTarget.matches(':focus-visible') && setCursor((old) => old ?? last)}
        onBlur={() => setCursor(null)}
        onKeyDown={key}
      >
        <svg viewBox={`0 0 ${size.width} ${size.height}`} width="100%" height="100%" aria-hidden="true" className="overflow-visible">
          {children(size, at)}
        </svg>
        {shown ? <Tip {...shown} size={size} /> : null}
      </div>
      <span id={hint} hidden>{labels.chartKeys}</span>
    </div>
  );
}

/**
 * In a wide chart the tooltip stands beside the cursor, on the side with more room. In a narrow one it slides: at the
 * left edge it hangs to the right, at the right edge to the left. Either way it cannot leave the box.
 */
function Tip({ x, y = 0, title, rows, size: { width, height } }: TipText & { size: Size }) {
  const part = (a: number, whole: number) => `${(-100 * Math.min(1, Math.max(0, a / whole))).toFixed(1)}%`;
  const narrow = width < 380;
  const place = {
    ...(narrow ? { left: x } : x > width / 2 ? { right: width - x + 12 } : { left: x + 12 }),
    top: y,
    transform: `translate(${narrow ? part(x, width) : 0}, ${part(y, height)})`,
    maxWidth: narrow ? width : width / 2,
  };
  return (
    <div aria-hidden="true" className="pointer-events-none absolute z-10 w-max rounded-adm bg-adm-raised px-2.5 py-2 text-[12px] leading-4 shadow-adm" style={place}>
      <p className="truncate font-medium text-adm-ink">{title}</p>
      <dl className="mt-1 grid gap-y-0.5">
        {rows.map((row, i) => (
          <div key={i} className="flex items-center gap-1.5">
            {row.color ? <Mark color={row.color} dash={row.dash} /> : null}
            {row.label ? <dt className="min-w-0 truncate text-adm-muted">{row.label}</dt> : null}
            <dd className={row.label ? 'ml-auto pl-3 font-medium whitespace-nowrap text-adm-ink' : 'font-medium text-adm-ink'}>{row.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** A short stroke in the series' colour. */
export function Mark({ color, dash }: { color: string; dash?: string }) {
  return (
    <svg width="10" height="4" viewBox="0 0 10 4" aria-hidden="true">
      <path d="M0 2H10" strokeWidth="3" style={{ stroke: color }} strokeDasharray={dash ? '2.5 1.5' : undefined} />
    </svg>
  );
}

/** The chart's values as a table, for whoever does not see the drawing. */
export function DataTable({ caption, head, rows }: { caption: string; head: readonly string[]; rows: readonly (readonly string[])[] }) {
  return (
    <div className="adm-sr">
      <table>
        <caption>{caption}</caption>
        <thead>
          <tr>{head.map((text, i) => <th key={i} scope="col">{text}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((cells, i) => (
            <tr key={i}>{cells.map((text, j) => (j === 0 ? <th key={j} scope="row">{text}</th> : <td key={j}>{text}</td>))}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** A chart with nothing to draw says so in its place. */
export function NoData({ minHeight }: { minHeight: number }) {
  const { labels } = useAdmin();
  return (
    <p className="flex flex-1 items-center justify-center text-adm-muted" style={{ minHeight }}>
      {labels.chartNoData}
    </p>
  );
}
