'use client';

import type { PanelData } from '../admin-types';
import { useAdmin } from '../ui/context';
import { Along, Grid, useNames, useTickText } from './axes';
import { DataTable, NoData, Plot, seriesColor, seriesDash, type TipText } from './plot';
import { areaPath, cut, extent, linePath, scaleY, spread, textWidth, ticks, type Point } from './scale';
import type { Size } from './use-size';

type Data = Extract<PanelData, { kind: 'area' | 'line' | 'bars' }>;

/** Values over time. The first series leads (area, 2 px); the others are lines to compare it with. */
export function TimeChart({ title, data, guess, minHeight }: { title: string; data: Data; guess: number; minHeight: number }) {
  const { labels, format } = useAdmin();
  const names = useNames(data.labels);
  const count = data.labels.length;
  const stacked = data.kind === 'area' && data.stacked === true && data.series.length > 1;

  // Where each series' line runs: its own values, or on top of the ones below it.
  const tops = data.series.map((series, s) =>
    data.labels.map((_, i): number | null => {
      const own = series.values[i];
      if (own === undefined || !Number.isFinite(own)) return null;
      if (!stacked) return own;
      return data.series.slice(0, s + 1).reduce((sum, below) => sum + (below.values[i] ?? 0), 0);
    }),
  );
  const { low, high } = extent(tops.flat().filter((v): v is number => v !== null), data.kind === 'area');
  const whole = data.format === 'money' || (data.format === 'number' && data.series.every((s) => s.values.every(Number.isInteger)));
  const grid = ticks(low, high, data.format, { whole });
  const texts = useTickText(grid, data.format);

  if (count === 0 || data.series.length === 0) return <NoData minHeight={minHeight} />;

  const many = data.series.length > 1;
  const longestName = Math.max(...data.series.map((s) => textWidth(s.label)));
  const lay = ({ width, height }: Size) => {
    const beside = many && width >= 480;
    const left = Math.max(...texts.map(textWidth)) + 8;
    const right = width - (beside ? Math.min(132, longestName + 22) : 8);
    const top = many && !beside ? 30 : 14;
    const bottom = height - 24;
    const x = (i: number) => (count === 1 ? (left + right) / 2 : left + (i / (count - 1)) * (right - left));
    const y = scaleY(Math.min(low, grid[0] ?? low), Math.max(high, grid.at(-1) ?? high), top, bottom - top);
    return { beside, left, right, top, bottom, x, y };
  };
  const tip = (i: number, size: Size): TipText => ({
    x: lay(size).x(i),
    title: names.long[i] ?? '',
    rows: data.series.flatMap((s, n) => {
      const v = s.values[i];
      return v === undefined ? [] : [{ label: s.label, value: format.figure(v, data.format), color: seriesColor(n), dash: seriesDash(n) }];
    }),
  });

  return (
    <>
      <Plot
        title={title}
        count={count}
        guess={guess}
        minHeight={minHeight}
        indexAt={(px, _, size) => {
          const { left, right } = lay(size);
          return count === 1 ? 0 : Math.round(((px - left) / Math.max(1, right - left)) * (count - 1));
        }}
        tip={tip}
      >
        {(size, at) => {
          const { beside, left, right, top, bottom, x, y } = lay(size);
          const points = tops.map((line) => line.map((v, i): Point | null => (v === null ? null : { x: x(i), y: y(v) })));
          const floor = y(Math.min(Math.max(0, low), high));
          const ends = points.map((line) => line.findLast((p) => p !== null) ?? null);
          const placed = spread(ends.map((p) => p?.y ?? bottom), 15, top, bottom);
          const lead = data.series[0]?.values.findLast((v) => v !== undefined);
          const leadEnd = ends[0];
          return (
            <>
              <Grid values={grid} texts={texts} y={y} left={left} right={right} />
              <Along names={names} x={x} left={left} width={size.width} height={size.height} room={right - left} />

              {stacked
                ? points.map((line, s) => (
                    <path key={s} d={areaPath(line, (i) => (s === 0 ? floor : (points[s - 1]?.[i]?.y ?? floor)))} style={{ fill: seriesColor(s), opacity: 0.32 }} />
                  )).reverse()
                : data.kind === 'area' && points[0]
                  ? <path d={areaPath(points[0], () => floor)} style={{ fill: seriesColor(0), opacity: 0.1 }} />
                  : null}
              {at !== null ? <path d={`M${Math.round(x(at)) + 0.5} ${top - 6}V${bottom}`} strokeWidth="1" style={{ stroke: 'var(--adm-muted)' }} /> : null}
              {/* The leading line is drawn last, so it lies on top. */}
              {points.map((line, s) => (
                <path key={s} d={linePath(line)} fill="none" strokeWidth={s === 0 ? 2 : 1.5} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={stacked ? undefined : seriesDash(s)} style={{ stroke: seriesColor(s) }} />
              )).reverse()}

              {/* The last point is where the eye should land; under the cursor, every line's point. */}
              {at === null
                ? leadEnd ? <Dot at={leadEnd} series={0} /> : null
                : points.map((line, s) => {
                    const p = line[at];
                    return p ? <Dot key={s} at={p} series={s} /> : null;
                  })}
              {at === null && !many && leadEnd && lead !== undefined ? (
                <text
                  x={count === 1 ? leadEnd.x : Math.min(leadEnd.x + 4, size.width)}
                  y={labelY(points[0] ?? [], leadEnd, textWidth(format.figure(lead, data.format)), bottom)}
                  textAnchor={count === 1 ? 'middle' : 'end'}
                  fontSize="11"
                  fontWeight="600"
                  className="fill-adm-ink"
                  style={{ stroke: 'var(--adm-surface)', strokeWidth: 4, paintOrder: 'stroke', strokeLinejoin: 'round' }}
                >
                  {format.figure(lead, data.format)}
                </text>
              ) : null}

              {many
                ? data.series.map((s, i) => {
                    const before = data.series.slice(0, i).reduce((sum, b) => sum + textWidth(b.label) + 34, 0);
                    const px = beside ? right + 12 : left + before;
                    const py = beside ? (placed[i] ?? 0) : 8;
                    if (!beside && px + 18 > size.width) return null;
                    return (
                      <g key={s.id}>
                        {beside ? null : <path d={`M${px} ${py}h12`} strokeWidth="2" strokeDasharray={stacked ? undefined : seriesDash(i)} style={{ stroke: seriesColor(i) }} />}
                        <text x={beside ? px : px + 17} y={py + 4} fontSize="11" fontWeight={i === 0 ? 600 : 400} className={i === 0 ? 'fill-adm-ink' : 'fill-adm-muted'}>
                          {cut(s.label, beside ? 114 : size.width - px - 17)}
                        </text>
                      </g>
                    );
                  })
                : null}
            </>
          );
        }}
      </Plot>
      <DataTable
        caption={title}
        head={[names.time ? labels.chartDate : labels.chartLabel, ...data.series.map((s) => s.label)]}
        rows={names.long.map((name, i) => [name, ...data.series.map((s) => (s.values[i] === undefined ? labels.cellEmpty : format.figure(s.values[i], data.format)))])}
      />
    </>
  );
}

/** Where the last value's figure stands free: above the end of the line, below it, or over the hill in front of it. */
function labelY(line: readonly (Point | null)[], end: Point, width: number, bottom: number): number {
  const near = line.filter((p): p is Point => p !== null && p !== end && p.x > end.x - width - 10);
  const high = Math.min(end.y, ...near.map((p) => p.y));
  const low = Math.max(end.y, ...near.map((p) => p.y));
  if (high > end.y - 6 && end.y > 24) return end.y - 10;
  if (low < end.y + 6 && end.y + 22 < bottom) return end.y + 19;
  return Math.max(11, high - 9);
}

function Dot({ at, series }: { at: Point; series: number }) {
  return <circle cx={at.x} cy={at.y} r="3.5" strokeWidth="2" style={{ fill: seriesColor(series), stroke: 'var(--adm-surface)' }} />;
}
