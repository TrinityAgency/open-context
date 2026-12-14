'use client';

import type { CSSProperties } from 'react';

import type { Tone } from '../admin-types';
import type { ScreenOf } from '../frame';
import { useAdmin } from '../ui/context';
import type { Entry } from './entries';
import { noon, useDayNames } from './entries';
import { hoursShown, laneColumns, placeDay, rulesOf, touchesDay, zoneMinute, type Block, type LaneColumn } from './hours';
import { say } from './say';

/** Pixels an hour is high, and the least an entry is drawn high, so that ten minutes can be read and clicked. */
const HOUR = 64;
const LEAST = 22;
const GUTTER = '3.75rem';

/** An entry is a quiet filled block with an edge in its tone. */
const LOOK: Record<Tone, string> = {
  neutral: 'border-l-[3px] border-adm-line-strong bg-adm-sunk',
  good: 'border-l-[3px] border-adm-good bg-adm-good-tint',
  warn: 'border-l-[3px] border-adm-warn bg-adm-warn-tint',
  bad: 'border-l-[3px] border-adm-bad bg-adm-bad-tint',
  info: 'border-l-[3px] border-adm-info bg-adm-info-tint',
};
/** One that waits for an answer is not settled yet: no fill, and a dashed edge all round. */
const WAITING: Record<Tone, string> = {
  neutral: 'border border-dashed border-adm-muted bg-adm-surface',
  good: 'border border-dashed border-adm-good bg-adm-surface',
  warn: 'border border-dashed border-adm-warn bg-adm-surface',
  bad: 'border border-dashed border-adm-bad bg-adm-surface',
  info: 'border border-dashed border-adm-info bg-adm-surface',
};
const lookOf = (entry: Entry): string => (entry.waiting ? WAITING : LOOK)[entry.tone];
/** The time blocked around a visit: the visit's own edge, paler, and fine hatching for time that is taken and not free. */
const MARGIN: Record<Tone, string> = {
  neutral: 'border-l-[3px] border-adm-line', good: 'border-l-[3px] border-adm-good/35', warn: 'border-l-[3px] border-adm-warn/40', bad: 'border-l-[3px] border-adm-bad/35', info: 'border-l-[3px] border-adm-info/35',
};
const HATCH = 'bg-[repeating-linear-gradient(135deg,var(--adm-line)_0_1px,transparent_1px_6px)]';

type Column = { key: string; day: string; lane: LaneColumn | null };

/** The hours of a week or a day: a column per day, or per person when it is one day, with a line at the present moment. */
export function TimeGrid({ screen, entries, days, period }: { screen: ScreenOf<'calendar'>; entries: readonly Entry[]; days: readonly string[]; period: string }) {
  const { labels, format, frame, address } = useAdmin();
  const names = useDayNames(frame.locale);
  const { page, span, resource } = screen;
  const zone = frame.timeZone;
  const today = format.dayKey(frame.now);
  const offersDay = page.spans?.includes('day') ?? false;

  const timed = entries.filter((entry) => !entry.allDay);
  const range = hoursShown(days, zone, timed, page.hours ?? { from: 8, to: 18 });
  const px = (minutes: number): number => (minutes * HOUR) / 60;
  const least = Math.ceil((LEAST * 60) / HOUR);
  const high = px((range.to - range.from) * 60);

  // One column per day; for a day, one per person: the options, then those who are none of them.
  const field = resource.fields.find((one) => one.key === page.laneKey);
  // Read as the conductor reads it: whom the address names and nobody knows (somebody who left) is nobody to filter by.
  const people = field?.options ?? [];
  const asked = (address.query[`f.${page.laneKey}`] ?? '').split(',').filter((value) => people.some((option) => option.value === value));
  // Whoever is asked for by name has a column, also somebody who left and has nothing that day.
  const options = asked.length === 0 ? people : people.filter((option) => asked.includes(option.value)).map(({ value, label }) => ({ value, label }));
  // Only what lies on the day makes a column: somebody who has an entry the day before is not a column of this one.
  const here = entries.filter((entry) => (entry.allDay ? entry.from <= (days[0] ?? '') && entry.to >= (days[0] ?? '') : touchesDay(entry, days[0] ?? '', zone)));
  const lanes = laneColumns(options, here.map((entry) => entry.lane));
  const columns: Column[] = span === 'week'
    ? days.map((day) => ({ key: day, day, lane: null }))
    : lanes.map((lane) => ({ key: lane.value, day: days[0] ?? '', lane }));
  const heads = span === 'week' || columns.length > 1;
  const of = (column: Column, list: readonly Entry[]): Entry[] => list.filter((entry) => column.lane === null || entry.lane === column.lane.value);
  const wholeDays = entries.filter((entry) => entry.allDay);
  const anyWhole = columns.some((column) => of(column, wholeDays).some((entry) => entry.from <= column.day && entry.to >= column.day));

  const template: CSSProperties = { gridTemplateColumns: `${GUTTER} repeat(${columns.length}, minmax(0, 1fr))` };
  // One set of rules for every column: they stand for the hours on the clock, which every day shows the same way.
  const rules = rulesOf(range);
  const at = zoneMinute(Date.parse(frame.now), zone) - range.from * 60;
  const nowAt = at >= 0 && at <= (range.to - range.from) * 60 ? at : null;

  return (
    <div role="group" aria-label={say(labels.calendarHours, { period })} className="border-y border-adm-line">
      <div className="sticky top-(--adm-top,0px) z-20 border-b border-adm-line bg-adm-surface">
        {heads ? (
          <div className="grid" style={template}>
            <span aria-hidden="true" />
            {columns.map((column) => (
              <div key={column.key} className="min-w-0 border-l border-adm-line">
                {column.lane ? (
                  <h3 className="truncate px-2 py-2 text-[13px] leading-5 font-medium text-adm-ink" title={column.lane.label || labels.calendarNobody}>{column.lane.label || labels.calendarNobody}</h3>
                ) : (
                  <DayHead day={column.day} today={today} openable={offersDay} />
                )}
              </div>
            ))}
          </div>
        ) : null}
        {anyWhole ? (
          <div className={`grid ${heads ? 'border-t border-adm-line' : ''}`} style={template}>
            <span className="px-2 py-1.5 text-right text-[11px] leading-4 text-adm-muted">{labels.calendarAllDay}</span>
            {columns.map((column) => (
              <ul key={column.key} className="min-w-0 space-y-0.5 border-l border-adm-line p-0.5">
                {of(column, wholeDays).filter((entry) => entry.from <= column.day && entry.to >= column.day).map((entry) => <li key={entry.id}><Whole entry={entry} /></li>)}
              </ul>
            ))}
          </div>
        ) : null}
      </div>

      <div className="grid" style={template}>
        <div aria-hidden="true" className="relative" style={{ height: high }}>
          {rules.map((rule, i) => <span key={i} className="absolute right-2 text-[11px] leading-4 text-adm-muted" style={{ top: px(rule.at) + 3 }}>{names.clock(rule.minute)}</span>)}
          {nowAt !== null && days.includes(today) ? <span className="absolute right-1 z-10 -translate-y-1/2 rounded-adm bg-adm-ink px-1 text-[11px] whitespace-nowrap leading-4 font-medium text-adm-surface" style={{ top: px(nowAt) }}>{format.time(frame.now)}</span> : null}
        </div>
        {columns.map((column) => {
          const blocks = placeDay(column.day, zone, of(column, timed), range, least);
          return (
            <div key={column.key} className={`relative min-w-0 border-l border-adm-line ${span === 'week' && column.day === today ? 'bg-adm-alt' : ''}`} style={{ height: high }}>
              {rules.map((rule, i) => <span key={i} aria-hidden="true" className="absolute inset-x-0 border-t border-adm-line" style={{ top: px(rule.at) }} />)}
              {/* The present moment passes behind the appointments, so it never strikes out a name or a time; its dot stays in front. */}
              {column.day === today && nowAt !== null ? (
                <div className="pointer-events-none absolute inset-x-0" style={{ top: px(nowAt) }}>
                  <span aria-hidden="true" className="block h-0.5 -translate-y-1/2 bg-adm-ink" />
                  <span className="adm-sr">{say(labels.calendarNow, { time: format.time(frame.now) })}</span>
                </div>
              ) : null}
              {/* One column of a whole page's width is too wide to read across: its entries keep to a line of text. */}
              <ul className={columns.length === 1 ? 'absolute inset-y-0 left-0 w-full max-w-3xl' : ''}>{blocks.map((block) => <li key={block.entry.id}><Appointment block={block} px={px} named={column.lane === null} /></li>)}</ul>
              {column.day === today && nowAt !== null ? <span aria-hidden="true" className="pointer-events-none absolute -left-1 z-10 size-2 -translate-y-1/2 rounded-full bg-adm-ink" style={{ top: px(nowAt) }} /> : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** The head of a day in a week: its weekday, and its number as a button that opens the day where the page has one. */
function DayHead({ day, today, openable }: { day: string; today: string; openable: boolean }) {
  const { labels, format, frame, setQuery } = useAdmin();
  const names = useDayNames(frame.locale);
  const mark = `inline-flex h-6 min-w-6 items-center justify-center rounded-full px-1 text-[13px] leading-none ${day === today ? 'bg-adm-ink font-semibold text-adm-surface' : 'text-adm-ink'}`;
  return (
    <h3 className="flex items-center gap-1.5 px-2 py-1.5">
      <span className="adm-label truncate">{names.weekday.format(noon(day))}</span>
      {openable ? (
        <button type="button" aria-label={say(labels.calendarOpenDay, { day: format.date(day) })} aria-current={day === today ? 'date' : undefined} onClick={() => setQuery({ span: 'day', day })} className={`${mark} hover:underline pointer-coarse:min-h-10`}>
          {Number(day.slice(8))}
        </button>
      ) : (
        <time dateTime={day} aria-current={day === today ? 'date' : undefined} aria-label={format.date(day)} className={mark}>{Number(day.slice(8))}</time>
      )}
    </h3>
  );
}

/** An entry of a whole day, above the hours. */
function Whole({ entry }: { entry: Entry }) {
  const { Link } = useAdmin();
  const look = `flex min-h-5 items-center gap-1.5 px-1.5 text-[12px] leading-4 text-adm-ink ${lookOf(entry)}`;
  const inner = <><span className="truncate">{entry.title}</span><span className="adm-sr">{[entry.who, entry.state].filter(Boolean).map((one) => `, ${one}`).join('')}</span></>;
  return entry.href ? <Link href={entry.href} title={[entry.title, entry.state].filter(Boolean).join(', ')} className={`${look} hover:bg-adm-sunk focus-visible:-outline-offset-2`}>{inner}</Link> : <span className={look}>{inner}</span>;
}

/** One appointment: its block, and the time blocked before and after it, which stands beside it in the same line. `named`: no column says whose it is, so the block does. */
function Appointment({ block, px, named }: { block: Block<Entry>; px: (minutes: number) => number; named: boolean }) {
  const { Link, format } = useAdmin();
  const { entry } = block;
  const high = px(block.height);
  // Lines of 16 px fit under the padding: the title always, then the time, then the meta as far as the height allows.
  const lines = Math.max(1, Math.floor((high - 4) / 16));
  const [start, until] = [format.time(entry.start), entry.end ? `–${format.time(entry.end)}` : ''];
  const when = `${start}${until}`;
  const under = [...(named && entry.who ? [{ key: '', text: entry.who }] : []), ...entry.meta.map((one) => ({ key: one.field.key, text: one.text }))];
  const spoken = [entry.title, `${format.date(entry.start)} ${when}`, entry.who, entry.state, ...entry.meta.map((one) => one.text)].filter(Boolean).join(', ');
  const style: CSSProperties = { top: px(block.top - block.marginTop), height: px(block.marginTop + block.height + block.marginBottom), left: `${(block.lane / block.lanes) * 100}%`, width: `${100 / block.lanes}%` };
  const look = `group @container relative block h-full w-full min-w-0 overflow-hidden px-1.5 py-0.5 text-left text-[12px] leading-4 ${lookOf(entry)}`;
  const inner = (
    <>
      <span aria-hidden="true" className="pointer-events-none absolute inset-0 group-hover:bg-adm-ink/5" />
      <span aria-hidden="true" className="relative block">
        {lines === 1 ? (
          <span className="flex min-w-0 items-baseline gap-1.5">
            <span className="min-w-0 truncate text-[13px] font-medium text-adm-ink">{entry.title}</span>
            {/* Where there is room for one of the two, it is the name: the place in the grid says the time. */}
            <span className="hidden shrink-0 text-adm-muted @min-[7rem]:inline">{start}<span className="hidden @min-[11rem]:inline">{until}</span></span>
          </span>
        ) : (
          <>
            <span className="block truncate text-[13px] font-medium text-adm-ink">{entry.title}</span>
            <span className="block truncate text-adm-body">{start}<span className="hidden @min-[5.5rem]:inline">{until}</span>{entry.waiting && entry.state ? <span className="hidden @min-[11rem]:inline">{` · ${entry.state}`}</span> : null}</span>
            {under.slice(0, Math.max(0, lines - 2)).map((one) => <span key={one.key} className="block truncate text-adm-muted">{one.text}</span>)}
          </>
        )}
      </span>
      <span className="adm-sr">{spoken}</span>
    </>
  );
  return (
    <div className="absolute flex flex-col pr-px pl-px" style={style} data-entry={entry.id}>
      {block.marginTop > 0 ? <span aria-hidden="true" className={`block shrink-0 ${HATCH} ${MARGIN[entry.tone]}`} style={{ height: px(block.marginTop) }} /> : null}
      <div className="min-h-0 flex-1">
        {entry.href
          ? <Link href={entry.href} title={[entry.title, when, entry.who, entry.state].filter(Boolean).join(', ')} className={`${look} focus-visible:-outline-offset-2`}>{inner}</Link>
          : <div className={look}>{inner}</div>}
      </div>
      {block.marginBottom > 0 ? <span aria-hidden="true" className={`block shrink-0 ${HATCH} ${MARGIN[entry.tone]}`} style={{ height: px(block.marginBottom) }} /> : null}
    </div>
  );
}
