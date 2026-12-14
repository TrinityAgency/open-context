'use client';

import { useState } from 'react';

import type { Field, Row, Tone, Value } from '../admin-types';
import type { ScreenOf, ScreenRow } from '../frame';
import { Cell, cellText, isFigure } from '../ui/cell';
import { useAdmin } from '../ui/context';
import { Button, toneText } from '../ui/primitives';
import { ActionRow } from './actions';
import { say } from './say';

/** One record: its state and key figures first, then the facts in sections, then what has happened to it. */
export function RecordView({ screen }: { screen: ScreenOf<'record'> }) {
  const { labels, format } = useAdmin();
  const { page, record, resource } = screen;
  const field = (key: string) => resource.fields.find((f) => f.key === key);
  const pick = (keys: readonly string[] | undefined) => (keys ?? []).flatMap((key) => field(key) ?? []);

  // Every field that stands on this page. The row may hold more: what an edit form starts from.
  const shown = pick([...(page.highlights ?? []), ...page.sections.flatMap((section) => section.fields)]);
  const status = page.statusKey ? field(page.statusKey) : undefined;
  const highlights = pick(page.highlights);
  const actions = screen.rowActions.filter((action) => record.allowed.includes(action.id));
  // What cannot be undone is never the button next to the finger.
  const ordered = [...actions.filter((action) => action.tone !== 'danger'), ...actions.filter((action) => action.tone === 'danger')];
  const title = cellText(field(resource.titleKey) ?? { key: 'id', label: '', kind: 'text' }, record.row, format, labels);
  const main = page.sections.filter((section) => !section.aside);
  const aside = page.sections.filter((section) => section.aside);

  return (
    <div className="@container border-t border-adm-line">
      {status || ordered.length ? (
        <div className="flex min-h-12 items-center justify-between gap-3 border-b border-adm-line px-4 py-2 @xl:px-6">
          <div className="min-w-0">{status ? <><span className="adm-sr">{labels.recordStatus}: </span><Cell field={status} row={record} /></> : null}</div>
          <ActionRow module={screen.module?.id ?? ''} actions={ordered} rows={[record]} many={resource.many} label={say(labels.recordMoreActions, { title })} lead />
        </div>
      ) : null}

      {highlights.length ? (
        <dl className="grid grid-cols-2 gap-px border-b border-adm-line bg-adm-line @xl:flex">
          {highlights.map((f, i) => (
            <div key={f.key} className={`min-w-0 flex-1 bg-adm-surface px-4 py-3 @xl:first:pl-6 ${i === highlights.length - 1 && highlights.length % 2 ? 'col-span-2' : ''}`}>
              <dt className="truncate text-[12px] leading-4 text-adm-muted">{f.label}</dt>
              <dd className={`mt-1 flex min-h-6 items-center text-adm-ink ${isFigure(f) ? 'text-[20px] leading-6 font-semibold tracking-[-0.01em]' : 'text-[14px] leading-6 font-medium'}`}>
                <span className="min-w-0"><Cell field={f} row={record} dense /></span>
              </dd>
            </div>
          ))}
        </dl>
      ) : null}

      <div className={aside.length ? '@min-[776px]:grid @min-[776px]:grid-cols-[minmax(0,1fr)_minmax(0,340px)] @min-[776px]:grid-rows-[auto_1fr]' : ''}>
        <div className="min-w-0">
          {main.map((section, i) => <Section key={i} title={section.title} fields={pick(section.fields)} record={record} shown={shown} />)}
        </div>
        {aside.length ? (
          <div className="min-w-0 @min-[776px]:col-start-2 @min-[776px]:row-span-2 @min-[776px]:row-start-1 @min-[776px]:border-l @min-[776px]:border-adm-line">
            {aside.map((section, i) => <Section key={i} title={section.title} fields={pick(section.fields)} record={record} shown={shown} narrow />)}
          </div>
        ) : null}
        {/* On a phone the history comes last, after the facts that stand beside it on a wide page. */}
        <History screen={screen} />
      </div>
    </div>
  );
}

function Section({ title, fields, record, shown, narrow = false }: { title: string; fields: readonly Field[]; record: ScreenRow; shown: readonly Field[]; narrow?: boolean }) {
  if (fields.length === 0) return null;
  const plain = fields.filter((f) => f.kind !== 'lines');
  const tables = fields.filter((f) => f.kind === 'lines');
  return (
    <section className={`border-b border-adm-line px-4 py-4 ${narrow ? '@xl:px-6 @min-[776px]:px-5' : '@xl:px-6'}`}>
      <h2 className="font-adm-heading text-[14px] leading-5 font-semibold text-adm-ink">{title}</h2>
      {plain.length ? (
        <dl className={`mt-2 ${narrow ? '' : 'gap-x-10 @4xl:columns-2'}`}>
          {plain.map((f) => (
            <div key={f.key} className={`grid break-inside-avoid gap-x-4 py-1.5 ${f.kind === 'longtext' ? '[column-span:all]' : 'grid-cols-[minmax(96px,34%)_minmax(0,1fr)]'}`}>
              {/* A section "Notes" with the one field "Notes" says it once. */}
              <dt className={fields.length === 1 && f.label === title ? 'adm-sr' : 'text-adm-muted'}>{f.label}</dt>
              <dd className="min-w-0 text-adm-ink"><Cell field={f} row={record} /></dd>
            </div>
          ))}
        </dl>
      ) : null}
      {tables.map((f) => <Lines key={f.key} field={f} record={record} shown={shown} labelled={tables.length > 1 || plain.length > 0} />)}
    </section>
  );
}

const rowsOf = (value: Value | undefined): Row[] =>
  Array.isArray(value) ? (value as readonly Value[]).flatMap((v, i) => (v && typeof v === 'object' && !Array.isArray(v) ? [{ id: String(i), ...(v as Readonly<Record<string, Value>>) }] : [])) : [];

/**
 * The small table of a `lines` field. Its sum is shown only where a field on this page says that very sum (an order's
 * "total"): a figure that tax or shipping would still change is not called a total here.
 */
function Lines({ field, record, shown, labelled }: { field: Field; record: ScreenRow; shown: readonly Field[]; labelled: boolean }) {
  const { labels } = useAdmin();
  const rows = rowsOf(record.row[field.key]);
  const columns = field.columns ?? [];
  const sumColumn = columns.findLast((column) => column.kind === 'money');
  const sum = sumColumn ? rows.reduce((total, row) => total + Number(row[sumColumn.key] ?? 0), 0) : 0;
  const total = sumColumn && columns.length > 1 && rows.length > 0 && sumColumn === columns.at(-1) ? shown.find((f) => f.kind === 'money' && record.row[f.key] === sum) : undefined;
  // On a phone a code stands under the name it belongs to, so the amounts stay in sight.
  const tucked = (column: Field, i: number) => i > 0 && column.kind === 'code';
  const codes = columns.filter(tucked);
  const drawn = (column: Field, row: Row, dense: boolean) => <Cell field={column} row={{ row, href: null, links: {}, allowed: [] }} dense={dense} />;
  if (rows.length === 0) return <p className="mt-2 text-adm-muted">{labelled ? `${field.label}: ` : ''}{labels.recordNoLines}</p>;
  return (
    // Too many columns for a phone scroll in their own box, which the keyboard can reach.
    <div className="adm-scroll -mx-4 mt-2 px-4 @xl:-mx-6 @xl:px-6" tabIndex={0} role="region" aria-label={field.label}>
      <table className="w-full">
        <caption className={labelled ? 'adm-label py-1 text-left' : 'adm-sr'}>{field.label}</caption>
        <thead>
          <tr className="border-b border-adm-line">
            {columns.map((column, i) => <th key={column.key} scope="col" className={`adm-label h-8 py-0 pr-4 pl-0 whitespace-nowrap last:pr-0 ${isFigure(column) ? 'text-right' : ''} ${i === 0 ? 'w-full' : ''} ${tucked(column, i) ? 'hidden @xl:table-cell' : ''}`}>{column.label}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="border-b border-adm-line">
              {columns.map((column, i) => (
                <td key={column.key} className={`h-9 py-1.5 pr-4 pl-0 last:pr-0 ${isFigure(column) ? 'text-right' : ''} ${i === 0 ? 'min-w-28 text-adm-ink' : 'whitespace-nowrap'} ${tucked(column, i) ? 'hidden @xl:table-cell' : ''}`}>
                  {drawn(column, row, i > 0)}
                  {i === 0 ? codes.map((code) => <span key={code.key} className="block text-adm-muted @xl:hidden">{drawn(code, row, true)}</span>) : null}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
        {total ? (
          <tfoot>
            <tr>
              <th scope="row" className="h-10 py-0 pr-4 pl-0 text-left font-medium text-adm-body">{total.label}</th>
              {columns.slice(1, -1).map((column, i) => <td key={column.key} className={tucked(column, i + 1) ? 'hidden @xl:table-cell' : ''} />)}
              <td className="p-0 text-right font-semibold text-adm-ink"><Cell field={total} row={record} /></td>
            </tr>
          </tfoot>
        ) : null}
      </table>
    </div>
  );
}

/* ── History ────────────────────────────────────────────────────────────────────────────────────────────────────── */

type Event = { id: string; at: string; title: string; text: string; who: string | null; tone: Tone };

const TONES: readonly string[] = ['neutral', 'good', 'warn', 'bad', 'info'];
const SHOWN = 8;

/** What the record itself tells and what the audit trail wrote, as one line of time, newest first. */
function History({ screen }: { screen: ScreenOf<'record'> }) {
  const { labels, format } = useAdmin();
  const [all, setAll] = useState(false);
  const key = screen.page.historyKey;
  const own = rowsOf(key ? screen.record.row[key] : undefined).map((row, i): Event => ({
    id: `own.${i}`,
    at: String(row.at ?? ''),
    title: String(row.title ?? ''),
    text: String(row.text ?? ''),
    who: null,
    tone: TONES.includes(String(row.tone)) ? (row.tone as Tone) : 'neutral',
  }));
  const trail = screen.trail.map((entry): Event => ({ id: entry.id, at: entry.at, title: entry.summary, text: '', who: entry.userName, tone: entry.tone }));
  const events = [...own, ...trail].filter((event) => event.at).sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  if (events.length === 0) return null;
  return (
    <section className="min-w-0 px-4 py-4 @xl:px-6">
      <h2 className="font-adm-heading text-[14px] leading-5 font-semibold text-adm-ink">{labels.recordHistory}</h2>
      <ol className="mt-3">
        {(all ? events : events.slice(0, SHOWN)).map((event) => (
          <li key={event.id} className="group/event relative grid grid-cols-[7px_minmax(0,1fr)] gap-x-3 pb-4 last:pb-0">
            {/* The line that joins the dots ends at the last one. */}
            <span aria-hidden="true" className="absolute top-3 bottom-[-4px] left-[3px] w-px bg-adm-line group-last/event:hidden" />
            <span aria-hidden="true" className={`relative mt-[7px] size-[7px] rounded-full ${event.tone === 'neutral' ? 'bg-adm-line-strong' : `bg-current ${toneText[event.tone]}`}`} />
            <div className="min-w-0">
              <p className="flex flex-wrap items-baseline justify-between gap-x-4">
                <span className="min-w-0 font-medium break-words text-adm-ink">{event.title}</span>
                <time dateTime={event.at} title={`${format.date(event.at)}, ${format.time(event.at)}`} className="text-[12px] whitespace-nowrap text-adm-muted">{format.ago(event.at)}</time>
              </p>
              {event.text || event.who ? <p className="break-words text-adm-muted">{[event.who, event.text].filter(Boolean).join(' · ')}</p> : null}
            </div>
          </li>
        ))}
      </ol>
      {!all && events.length > SHOWN ? <Button tone="quiet" onClick={() => setAll(true)} className="mt-2 -ml-3">{say(labels.recordHistoryAll, { n: events.length })}</Button> : null}
    </section>
  );
}

