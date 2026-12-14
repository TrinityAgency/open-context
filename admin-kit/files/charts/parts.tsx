'use client';

import { useState } from 'react';

import type { PanelData, Tone } from '../admin-types';
import { useAdmin } from '../ui/context';
import { Icon } from '../ui/icon';
import { Tag, toneText } from '../ui/primitives';
import { say } from '../views/say';
import { DataTable, NoData, Plot, seriesColor, type TipText } from './plot';
import { cut, pickLabels, textWidth } from './scale';
import { useShort } from './use-short';
import type { Size } from './use-size';

type Of<K extends PanelData['kind']> = Extract<PanelData, { kind: K }>;

const toneColor: Record<Tone, string> = {
  neutral: 'var(--adm-series-4)', good: 'var(--adm-good)', warn: 'var(--adm-warn)', bad: 'var(--adm-bad)', info: 'var(--adm-info)',
};

const amount = (n: number): number => (Number.isFinite(n) ? Math.max(0, n) : 0);

/* ── Spark: a line without axes ─────────────────────────────────────────────────────────────────────────────────── */

/** The shape of a development. Only beside a figure that says the value; it has no words of its own. */
export function Spark({ values, lead = false, className = '' }: { values: readonly number[]; lead?: boolean; className?: string }) {
  const own = values.filter(Number.isFinite);
  if (own.length < 2) return null;
  const low = Math.min(...own);
  const high = Math.max(...own);
  const at = (v: number, i: number) => ({ x: (i / (own.length - 1)) * 100, y: high === low ? 50 : 92 - ((v - low) / (high - low)) * 84 });
  const points = own.map(at);
  const end = points[points.length - 1];
  const path = points.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join('');
  const color = lead ? 'var(--adm-series-1)' : 'var(--adm-series-2)';
  return (
    <span aria-hidden="true" className={`relative block ${className}`}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" width="100%" height="100%" className="absolute inset-0 overflow-visible">
        {lead ? <path d={`${path}V100H0Z`} style={{ fill: color, opacity: 0.1 }} /> : null}
        <path d={path} fill="none" strokeWidth={lead ? 2 : 1.5} vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" style={{ stroke: color }} />
      </svg>
      {/* Outside the drawing, because the drawing is stretched and a circle in it would not stay round. */}
      {end ? <span className="absolute -mt-[2.5px] -ml-[2.5px] size-[5px] rounded-full" style={{ left: `${end.x}%`, top: `${end.y}%`, background: color }} /> : null}
    </span>
  );
}

/* ── Stat: one figure ───────────────────────────────────────────────────────────────────────────────────────────── */

export function Stat({ data, lead = false, strip = false }: { data: Of<'stat'>; lead?: boolean; /** Beside others: the figures stand on one line, whatever their size. */ strip?: boolean }) {
  const { format } = useAdmin();
  const short = useShort();
  const whole = format.figure(data.value, data.format);
  // A figure of nine places is not read at a glance; the exact one stays in its title and for a screen reader.
  const brief = whole.length > 11 ? short(data.value, data.format) : whole;
  const direction = data.delta === undefined || Math.abs(data.delta) < 0.0005 ? 'flat' : data.delta > 0 ? 'up' : 'down';
  const tone: Tone = direction === 'flat' || !data.goodWhen ? 'neutral' : direction === data.goodWhen ? 'good' : 'bad';
  return (
    <div className="flex flex-col gap-2">
      {/* One height for every size, so the figures of a strip stand on one line. Where the cell is too narrow for both,
          the spark moves to a second line, which is not shown. */}
      <div className={`-mr-[3px] flex flex-wrap justify-between gap-x-3 overflow-hidden pr-[3px] ${strip ? 'h-9' : 'h-7'}`}>
        <p title={brief === whole ? undefined : whole} className={`flex h-full items-end leading-none font-semibold tracking-[-0.01em] whitespace-nowrap text-adm-ink ${lead ? 'text-[28px]' : 'text-[20px]'}`}>
          {brief === whole ? whole : <><span aria-hidden="true" suppressHydrationWarning>{brief}</span><span className="adm-sr">{whole}</span></>}
        </p>
        {data.spark ? <span className="flex h-full max-w-28 flex-1 basis-12 items-end"><Spark values={data.spark} lead={lead} className={`w-full ${lead ? 'h-8' : 'h-6'}`} /></span> : null}
      </div>
      <p className="min-h-4 text-[12px] leading-4 text-adm-muted">
        {data.delta === undefined ? null : (
          <span className={`mr-1 inline-flex items-baseline gap-0.5 font-medium whitespace-nowrap ${toneText[tone]}`}>
            <Icon name={direction === 'flat' ? 'minus' : direction === 'up' ? 'arrow-up' : 'arrow-down'} size={12} className="self-center" />
            {format.delta(data.delta)}
          </span>
        )}
        {data.delta === undefined ? null : data.compare}
      </p>
    </div>
  );
}

/* ── Split: parts of a whole ────────────────────────────────────────────────────────────────────────────────────── */

const SHOWN = 5;

/** One bar cut into its parts, and the parts in words. Beyond five colours nothing is told apart, so the rest is one part. */
export function Split({ title, data }: { title: string; data: Of<'split'> }) {
  const { labels, format } = useAdmin();
  const [over, setOver] = useState<number | null>(null);
  const items = data.items.map((item) => ({ ...item, value: amount(item.value) }));
  const total = items.reduce((sum, item) => sum + item.value, 0);
  const share = (v: number) => format.percent(total ? v / total : 0);
  if (items.length === 0) return <NoData minHeight={120} />;

  const toned = items.some((item) => item.tone && item.tone !== 'neutral');
  const order = toned ? items : [...items].sort((a, b) => b.value - a.value);
  const rest = order.length > SHOWN + 1 ? order.slice(SHOWN) : [];
  const parts = (rest.length ? order.slice(0, SHOWN) : order).map((item, i) => ({ label: item.label, value: item.value, color: toned ? toneColor[item.tone ?? 'neutral'] : i < SHOWN ? seriesColor(i) : 'var(--adm-line-strong)' }));
  if (rest.length) parts.push({ label: say(labels.chartOthers, { n: rest.length }), value: rest.reduce((sum, item) => sum + item.value, 0), color: 'var(--adm-line-strong)' });

  return (
    <>
      <div aria-hidden="true" className="flex flex-1 flex-col gap-3" onPointerLeave={() => setOver(null)}>
        <div className="flex h-3 gap-px bg-adm-surface">
          {total === 0 ? <span className="flex-1 bg-adm-sunk" /> : parts.map((part, i) =>
            part.value > 0 ? <span key={i} onPointerEnter={() => setOver(i)} className={`min-w-[2px] transition-opacity duration-100 ${over !== null && over !== i ? 'opacity-30' : ''}`} style={{ flexGrow: part.value, flexBasis: 0, background: part.color }} /> : null,
          )}
        </div>
        <ul>
          {parts.map((part, i) => (
            <li key={i} onPointerEnter={() => setOver(i)} className="flex h-7 items-center gap-2 border-b border-adm-line last:border-b-0">
              <span className="size-2 shrink-0" style={{ background: part.color }} />
              <span className="min-w-0 flex-1 truncate text-adm-body" title={part.label}>{part.label}</span>
              <span className="font-medium whitespace-nowrap text-adm-ink">{format.figure(part.value, data.format)}</span>
              <span className="w-13 text-right whitespace-nowrap text-adm-muted">{share(part.value)}</span>
            </li>
          ))}
        </ul>
      </div>
      <DataTable caption={title} head={[labels.chartLabel, labels.chartValue, labels.chartShare]} rows={items.map((item) => [item.label, format.figure(item.value, data.format), share(item.value)])} />
    </>
  );
}

/* ── Rank: each against the largest ─────────────────────────────────────────────────────────────────────────────── */

export function Rank({ data }: { data: Of<'rank'> }) {
  const { format, Link } = useAdmin();
  if (data.items.length === 0) return <NoData minHeight={120} />;
  const most = Math.max(...data.items.map((item) => Math.abs(item.value)), 0);
  return (
    <ol className="-mx-2 flex-1">
      {data.items.map((item, i) => (
        <li key={i} className={`relative rounded-adm px-2 pt-1 pb-2 ${item.href ? 'hover:bg-adm-sunk' : ''}`}>
          <div className="flex items-baseline gap-2 leading-5">
            <span className="min-w-0 truncate font-medium text-adm-ink" title={item.label}>
              {item.href ? <Link href={item.href} className="after:absolute after:inset-0 after:content-['']">{item.label}</Link> : item.label}
            </span>
            {item.note ? <span className="min-w-0 shrink-[1000] truncate text-[12px] text-adm-muted">{item.note}</span> : null}
            <span className="ml-auto pl-2 whitespace-nowrap text-adm-ink">{format.figure(item.value, data.format)}</span>
          </div>
          <span aria-hidden="true" className="mt-0.5 block h-[3px] bg-adm-sunk">
            <span className="block h-full" style={{ width: `${most ? (Math.abs(item.value) / most) * 100 : 0}%`, background: item.value < 0 ? 'var(--adm-series-2)' : 'var(--adm-series-1)' }} />
          </span>
        </li>
      ))}
    </ol>
  );
}

/* ── Funnel: steps that lose people ─────────────────────────────────────────────────────────────────────────────── */

export function Funnel({ title, data }: { title: string; data: Of<'funnel'> }) {
  const { labels, format } = useAdmin();
  const steps = data.steps.map((step) => ({ ...step, value: amount(step.value) }));
  const first = steps[0]?.value ?? 0;
  const of = (v: number, whole: number) => (whole ? v / whole : 0);
  const kept = steps.map((step, i) => (i === 0 ? 1 : of(step.value, steps[i - 1]?.value ?? 0)));
  // The step that loses the largest part is the one worth a look, so it is the one that is marked.
  const worst = kept.reduce((low, k, i) => (i > 0 && (low === 0 || k < (kept[low] ?? 1)) ? i : low), 0);
  if (steps.length === 0) return <NoData minHeight={120} />;
  return (
    <>
      <ol aria-hidden="true" className="flex flex-col gap-3">
        {steps.map((step, i) => (
          <li key={i}>
            <div className="flex items-baseline gap-2 leading-5">
              <span className="min-w-0 truncate text-adm-body" title={step.label}>{step.label}</span>
              {i > 0 && first > 0 ? (
                <span className={`text-[12px] whitespace-nowrap ${i === worst && (kept[i] ?? 1) < 1 ? 'font-medium text-adm-bad' : 'text-adm-muted'}`}>
                  {format.delta((kept[i] ?? 1) - 1)}
                </span>
              ) : null}
              <span className="ml-auto font-medium whitespace-nowrap text-adm-ink">{format.number(step.value)}</span>
              <span className="w-13 text-right whitespace-nowrap text-adm-muted">{format.percent(of(step.value, first))}</span>
            </div>
            <span className="mt-0.5 block h-3 bg-adm-sunk">
              <span className={`block h-full ${step.value > 0 ? 'min-w-px' : ''}`} style={{ width: `${Math.min(1, of(step.value, first)) * 100}%`, background: 'var(--adm-series-1)' }} />
            </span>
          </li>
        ))}
      </ol>
      <DataTable
        caption={title}
        head={[labels.chartLabel, labels.chartValue, labels.chartOfFirst, labels.chartOfPrevious]}
        rows={steps.map((step, i) => [step.label, format.number(step.value), format.percent(of(step.value, first)), format.percent(kept[i] ?? 1)])}
      />
    </>
  );
}

/* ── Heat: a grid of intensities ────────────────────────────────────────────────────────────────────────────────── */

export function Heat({ title, data, guess }: { title: string; data: Of<'heat'>; guess: number }) {
  const { labels, format } = useAdmin();
  const short = useShort();
  const { rows, cols, values } = data;
  if (rows.length === 0 || cols.length === 0) return <NoData minHeight={160} />;

  const all = values.flat().filter(Number.isFinite);
  const most = Math.max(0, ...all);
  const value = (r: number, c: number) => values[r]?.[c] ?? 0;
  const color = (v: number) => (v <= 0 || most === 0 ? 'var(--adm-sunk)' : `color-mix(in oklab, var(--adm-series-1) ${Math.round(12 + 88 * (v / most))}%, var(--adm-surface))`);
  const longest = Math.max(...rows.map(textWidth));

  const lay = ({ width, height }: Size) => {
    const left = Math.min(width * 0.3, longest + 10);
    const bottom = height - 46;
    return { left, bottom, w: (width - left) / cols.length, h: bottom / rows.length };
  };
  const tip = (i: number, size: Size): TipText => {
    const { left, w, h } = lay(size);
    const r = Math.floor(i / cols.length);
    const c = i % cols.length;
    return { x: left + w * (c + 0.5), y: h * (r + 0.5), title: `${rows[r] ?? ''}, ${cols[c] ?? ''}`, rows: [{ label: '', value: format.figure(value(r, c), data.format) }] };
  };
  return (
    <>
      <Plot
        title={title}
        count={rows.length * cols.length}
        guess={guess}
        minHeight={rows.length * 22 + 46}
        indexAt={(x, y, size) => {
          const { left, w, h } = lay(size);
          const r = Math.min(rows.length - 1, Math.max(0, Math.floor(y / h)));
          const c = Math.min(cols.length - 1, Math.max(0, Math.floor((x - left) / w)));
          return r * cols.length + c;
        }}
        keyTo={(from, key) => {
          const r = Math.floor(from / cols.length);
          const c = from % cols.length;
          const row = Math.min(rows.length - 1, Math.max(0, r + (key === 'ArrowDown' ? 1 : key === 'ArrowUp' ? -1 : 0)));
          const col = Math.min(cols.length - 1, Math.max(0, c + (key === 'ArrowRight' ? 1 : key === 'ArrowLeft' ? -1 : 0)));
          return row * cols.length + col;
        }}
        tip={tip}
      >
        {(size, at) => {
          const { left, bottom, w, h } = lay(size);
          const widest = Math.max(...cols.map(textWidth));
          const key = Math.min(120, size.width / 3);
          return (
            <>
              {rows.map((name, r) => (
                <g key={r}>
                  <text x={0} y={h * (r + 0.5) + 4} fontSize="11" className="fill-adm-muted">{cut(name, left - 6)}</text>
                  {cols.map((_, c) => <rect key={c} x={left + c * w + 0.5} y={r * h + 0.5} width={Math.max(1, w - 1)} height={Math.max(1, h - 1)} style={{ fill: color(value(r, c)) }} />)}
                </g>
              ))}
              {at !== null ? <rect x={left + (at % cols.length) * w} y={Math.floor(at / cols.length) * h} width={w} height={h} fill="none" strokeWidth="2" style={{ stroke: 'var(--adm-ink)' }} /> : null}
              {pickLabels(cols.length, size.width - left, widest + 10).map((c) => (
                <text key={c} x={left + w * (c + 0.5)} y={bottom + 15} textAnchor="middle" fontSize="11" className="fill-adm-muted">{cols[c]}</text>
              ))}
              {/* What the darkest cell stands for. */}
              {most > 0 ? (
                <g transform={`translate(${size.width - key} ${size.height - 8})`}>
                  {Array.from({ length: 6 }, (_, i) => <rect key={i} x={(i * key) / 6} y={0} width={key / 6 - 1} height={8} style={{ fill: color((i / 5) * most) }} />)}
                  <text x={-8} y={8} textAnchor="end" fontSize="11" className="fill-adm-muted" suppressHydrationWarning>{say(labels.chartHeatKey, { low: short(0, data.format), high: short(most, data.format) })}</text>
                </g>
              ) : null}
            </>
          );
        }}
      </Plot>
      <DataTable caption={title} head={[labels.chartLabel, ...cols]} rows={rows.map((name, r) => [name, ...cols.map((_, c) => format.figure(value(r, c), data.format))])} />
    </>
  );
}

/* ── Meter: how far along ───────────────────────────────────────────────────────────────────────────────────────── */

export function Meter({ title, data }: { title: string; data: Of<'meter'> }) {
  const { labels, format } = useAdmin();
  const short = useShort();
  const figure = (v: number) => {
    const whole = format.figure(v, data.format);
    return whole.length > 11 ? short(v, data.format) : whole;
  };
  const part = data.max > 0 ? Math.max(0, data.value / data.max) : 0;
  return (
    <div className="flex flex-col gap-2">
      <p className="flex items-baseline justify-between gap-2">
        <span className="text-[20px] leading-none font-semibold tracking-[-0.01em] text-adm-ink">{format.percent(part)}</span>
        <span className="truncate text-[12px] leading-4 text-adm-muted" suppressHydrationWarning>{say(labels.chartOf, { n: figure(data.value), total: figure(data.max) })}</span>
      </p>
      <div role="meter" aria-label={title} aria-valuemin={0} aria-valuemax={Math.max(data.max, 1)} aria-valuenow={Math.min(Math.max(0, data.value), Math.max(data.max, 1))} aria-valuetext={format.percent(part)} className="h-2 bg-adm-sunk">
        <span className="block h-full" style={{ width: `${Math.min(1, part) * 100}%`, background: 'var(--adm-series-1)' }} />
      </div>
      <p className="min-h-4 text-[12px] leading-4 text-adm-muted">{data.note}</p>
    </div>
  );
}

/* ── Records: the few that need a look ──────────────────────────────────────────────────────────────────────────── */

export function Records({ data }: { data: Of<'records'> }) {
  const { Link } = useAdmin();
  if (data.items.length === 0) {
    return <p className="flex items-start gap-2 text-adm-muted"><Icon name="check" size={14} className="mt-[3px]" />{data.empty}</p>;
  }
  return (
    <ul className="-mr-(--pr) -mb-4 -ml-(--pl) flex-1 border-t border-adm-line">
      {data.items.map((item) => (
        <li key={item.id} className={`relative flex min-h-10 items-center gap-3 border-b border-adm-line py-2 pr-(--pr) pl-(--pl) last:border-b-0 ${item.href ? 'hover:bg-adm-alt' : ''}`}>
          <span className="min-w-0 flex-1">
            <span className="block truncate font-medium text-adm-ink">
              {item.href ? <Link href={item.href} className="after:absolute after:inset-0 after:content-['']">{item.title}</Link> : item.title}
            </span>
            {item.note ? <span className="block truncate text-[12px] leading-4 text-adm-muted">{item.note}</span> : null}
          </span>
          {item.value ? <span className="whitespace-nowrap text-adm-ink">{item.value}</span> : null}
          {item.toneLabel ? <Tag tone={item.tone}>{item.toneLabel}</Tag> : null}
        </li>
      ))}
    </ul>
  );
}
