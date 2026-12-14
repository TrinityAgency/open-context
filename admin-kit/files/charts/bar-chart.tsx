'use client';

import type { PanelData } from '../admin-types';
import { useAdmin } from '../ui/context';
import { Along, Grid, useNames, useTickText } from './axes';
import { DataTable, NoData, Plot, seriesColor, type TipText } from './plot';
import { cut, extent, scaleY, textWidth, ticks } from './scale';
import type { Size } from './use-size';

type Data = Extract<PanelData, { kind: 'area' | 'line' | 'bars' }>;
type Bar = { series: number; from: number; to: number; slot: number };

/**
 * Amounts side by side. Dates and short names stand upright; up to 16 long names lie down, so every one is read level
 * and in full. That choice depends on the data alone, never on the width, so the panel keeps its height.
 */
export function BarChart({ title, data, guess, minHeight }: { title: string; data: Data; guess: number; minHeight: number }) {
  const { labels, format } = useAdmin();
  const names = useNames(data.labels);
  const count = data.labels.length;
  const stacked = data.stacked === true && data.series.length > 1;
  const longest = Math.max(0, ...data.labels.map((l) => l.length));
  const lying = !names.time && count <= 16 && ((longest > 10 && count > 3) || count * (longest * 6.2 + 10) > 640);

  // Stacked parts grow away from zero on both sides, so a negative part never hides behind a positive one.
  const bars: Bar[][] = data.labels.map((_, i) => {
    let up = 0;
    let down = 0;
    return data.series.flatMap((s, n): Bar[] => {
      const v = s.values[i];
      if (v === undefined || !Number.isFinite(v)) return [];
      if (!stacked) return [{ series: n, from: 0, to: v, slot: n }];
      const from = v < 0 ? down : up;
      if (v < 0) down += v;
      else up += v;
      return [{ series: n, from, to: from + v, slot: 0 }];
    });
  });
  const { low, high } = extent(bars.flat().flatMap((b) => [b.from, b.to]), true);
  const whole = data.format === 'money' || (data.format === 'number' && data.series.every((s) => s.values.every(Number.isInteger)));
  const grid = ticks(low, high, data.format, { whole });
  const texts = useTickText(grid, data.format);

  if (count === 0 || data.series.length === 0) return <NoData minHeight={minHeight} />;

  const slots = stacked ? 1 : data.series.length;
  const many = data.series.length > 1;
  const axisLow = Math.min(low, grid[0] ?? low);
  const axisHigh = Math.max(high, grid.at(-1) ?? high);

  const lay = ({ width, height }: Size) => {
    const top = many ? 30 : lying ? 4 : 14;
    const bottom = height - 24;
    const left = lying ? Math.min(width * 0.4, textWidth('m'.repeat(longest)) + 10) : Math.max(...texts.map(textWidth)) + 8;
    const right = width - (lying ? 14 : 4);
    const along = lying ? bottom - top : right - left;
    const band = along / count;
    const gap = slots > 1 && band > 12 ? 1 : 0;
    const thick = Math.max(0.75, Math.min(lying ? 14 : 36, (band - Math.min(band * 0.35, 18)) / slots - gap));
    const start = (lying ? top : left) + (band - slots * thick - (slots - 1) * gap) / 2;
    const value = lying
      ? (v: number) => left + ((v - axisLow) / Math.max(1e-9, axisHigh - axisLow)) * (right - left)
      : scaleY(axisLow, axisHigh, top, bottom - top);
    return { top, bottom, left, right, band, gap, thick, start, value };
  };
  const tip = (i: number, size: Size): TipText => {
    const { left, top, band, value } = lay(size);
    return {
      x: lying ? value(Math.max(0, ...(bars[i] ?? []).map((b) => b.to))) : left + band * (i + 0.5),
      y: lying ? top + band * (i + 0.5) : undefined,
      title: names.long[i] ?? '',
      rows: data.series.flatMap((s, n) => {
        const v = s.values[i];
        return v === undefined ? [] : [{ label: s.label, value: format.figure(v, data.format), color: seriesColor(n) }];
      }),
    };
  };

  return (
    <>
      <Plot
        title={title}
        count={count}
        guess={guess}
        minHeight={lying ? Math.max(minHeight, count * (slots * 12 + 12) + (many ? 54 : 28)) : minHeight}
        indexAt={(px, py, size) => {
          const { left, top, band } = lay(size);
          return Math.floor(((lying ? py - top : px - left)) / band);
        }}
        keyTo={lying ? (from, key) => from + (key === 'ArrowDown' || key === 'ArrowRight' ? 1 : -1) : undefined}
        tip={tip}
      >
        {(size, at) => {
          const { top, bottom, left, right, band, gap, thick, start, value } = lay(size);
          return (
            <>
              {at !== null
                ? lying
                  ? <rect x={0} y={top + at * band} width={size.width} height={band} className="fill-adm-sunk" />
                  : <rect x={left + at * band} y={top - 6} width={band} height={bottom - top + 6} className="fill-adm-sunk" />
                : null}
              {lying
                ? grid.map((v, i) => (
                    <g key={v}>
                      <path d={`M${Math.round(value(v)) + 0.5} ${top}V${bottom}`} strokeWidth="1" style={{ stroke: v === 0 ? 'var(--adm-line-strong)' : 'var(--adm-line)' }} />
                      {(grid.length - 1 - i) % Math.ceil(grid.length / Math.max(1, Math.floor((right - left) / (Math.max(...texts.map(textWidth)) + 16)))) === 0
                        ? <text x={value(v)} y={size.height - 5} textAnchor={i === grid.length - 1 ? 'end' : i === 0 ? 'start' : 'middle'} dx={i === grid.length - 1 ? 12 : 0} fontSize="11" className="fill-adm-muted" suppressHydrationWarning>{texts[i]}</text>
                        : null}
                    </g>
                  ))
                : <Grid values={grid} texts={texts} y={value} left={left} right={right} />}

              {bars.map((own, i) =>
                own.map((bar) => {
                  const a = value(bar.from);
                  const b = value(bar.to);
                  // A value that is not zero is never invisible; parts of a stack are parted by a line of the surface.
                  const length = Math.max(bar.from === bar.to ? 0 : 1, Math.abs(a - b) - (stacked && bar.from !== 0 ? 1 : 0));
                  const side = start + i * band + bar.slot * (thick + gap);
                  return lying
                    ? <rect key={bar.series} x={bar.to >= bar.from ? b - length : b} y={side} width={length} height={thick} style={{ fill: seriesColor(bar.series) }} />
                    : <rect key={bar.series} x={side} y={bar.to >= bar.from ? b : b - length} width={thick} height={length} style={{ fill: seriesColor(bar.series) }} />;
                }),
              )}

              {lying
                ? names.short.map((name, i) => <text key={i} x={0} y={top + band * (i + 0.5) + 4} fontSize="12" className={at === i ? 'fill-adm-ink' : 'fill-adm-body'}>{cut(name, left - 4)}</text>)
                : <Along names={names} x={(i) => left + band * (i + 0.5)} left={left} width={size.width} height={size.height} room={right - left} />}

              {many
                ? data.series.map((s, i) => {
                    const px = (lying ? 0 : left) + data.series.slice(0, i).reduce((sum, b) => sum + textWidth(b.label) + 28, 0);
                    if (px + 14 > size.width) return null;
                    return (
                      <g key={s.id}>
                        <rect x={px} y={4} width={8} height={8} style={{ fill: seriesColor(i) }} />
                        <text x={px + 13} y={12} fontSize="11" className="fill-adm-body">{cut(s.label, size.width - px - 13)}</text>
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
