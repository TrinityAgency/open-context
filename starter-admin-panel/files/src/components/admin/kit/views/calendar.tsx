'use client';

import type { CalendarSpan, Tone } from '../admin-types';
import type { ScreenOf } from '../frame';
import { useAdmin } from '../ui/context';
import { Button, Empty, IconButton, Tag, toneText } from '../ui/primitives';
import { DayList } from './day-list';
import { Drop } from './drop';
import { noon, useDayNames, useEntries, type Entry } from './entries';
import { FilterChips, FilterMenus, useFilters } from './filters';
import { spanOf, touchesDay } from './hours';
import { Notice } from './notice';
import { addDays, addMonths, firstWeekday, placeWeek, weeksOf } from './month';
import { say } from './say';
import { TimeGrid } from './time-grid';

/** Lines a day shows before the rest goes behind "+3 more". */
const LANES = 3;

const FILL: Record<Tone, string> = { neutral: 'bg-adm-sunk', good: 'bg-adm-good-tint', warn: 'bg-adm-warn-tint', bad: 'bg-adm-bad-tint', info: 'bg-adm-info-tint' };

/** A month as weeks and days, or a week or a day with its hours; on a narrow page the same entries as a list. */
export function CalendarView({ screen }: { screen: ScreenOf<'calendar'> }) {
  const { labels, format, frame, pending, setQuery } = useAdmin();
  const { page, resource, month, span, day } = screen;
  const today = format.dayKey(frame.now);
  const entries = useEntries(screen);
  const names = useDayNames(frame.locale);

  const offered: readonly CalendarSpan[] = page.spans ?? ['month'];
  const days = span === 'month' ? [] : spanOf(span, day, firstWeekday(frame.locale));
  const name = span === 'month' ? format.month(month) : span === 'week' ? say(labels.calendarFromTo, { from: format.dateShort(days[0] ?? day), to: format.date(days.at(-1) ?? day) }) : names.day.format(noon(day));

  // Whose entries: a filter for one person or all, where the page names the people and there is more than one.
  const people = resource.fields.find((one) => one.key === page.laneKey);
  const filtering = useFilters(people && (people.options?.length ?? 0) > 1 ? [people] : []);

  const step = (n: number) => setQuery(span === 'month' ? { month: addMonths(month, n) } : { day: addDays(day, n * (span === 'week' ? 7 : 1)) });
  // What the two arrows of each span do, in words.
  const words = {
    month: { previous: labels.calendarPrevious, next: labels.calendarNext },
    week: { previous: labels.calendarPreviousWeek, next: labels.calendarNextWeek },
    day: { previous: labels.calendarPreviousDay, next: labels.calendarNextDay },
  }[span];
  const here = span === 'month' ? today.slice(0, 7) === month : today === day;
  const goTo = (to: CalendarSpan) => {
    if (to === span) return;
    // The month a week or a day lies in, and a day of the month shown (today when it is in it).
    if (to === 'month') setQuery({ span: to, month: day.slice(0, 7), day: null });
    else setQuery({ span: to, day: span === 'month' ? (today.slice(0, 7) === month ? today : `${month}-01`) : day, month: null });
  };

  const toolbar = offered.length > 1 || filtering.filters.length > 0;
  const quiet = span !== 'month' && !entries.some((entry) => (entry.allDay ? entry.from <= (days.at(-1) ?? day) && entry.to >= (days[0] ?? day) : days.some((one) => touchesDay(entry, one, frame.timeZone))));

  return (
    <div className="@container border-t border-adm-line">
      <div className="flex min-h-12 items-center gap-1 px-4 py-2 pointer-coarse:min-h-14 @xl:px-6">
        <h2 aria-live="polite" className="mr-auto truncate font-adm-heading text-[14px] font-semibold text-adm-ink">{name}</h2>
        <IconButton icon="arrow-left" label={words.previous} onClick={() => step(-1)} />
        <IconButton icon="arrow-right" label={words.next} onClick={() => step(1)} />
        <Button disabled={here} onClick={() => setQuery(span === 'month' ? { month: null } : { day: null })} className="ml-1">{labels.calendarToday}</Button>
      </div>
      {toolbar ? (
        <div className="flex flex-wrap items-center gap-2 px-4 pb-2 @xl:px-6">
          {offered.length > 1 ? (
            <div role="group" aria-label={labels.calendarSpans} className="flex gap-1">
              {offered.map((one) => (
                <button key={one} type="button" aria-pressed={one === span} onClick={() => goTo(one)} className={`inline-flex h-8 items-center rounded-adm px-2.5 font-medium focus-visible:outline-offset-[-2px] pointer-coarse:h-10 ${one === span ? 'bg-adm-sunk text-adm-ink' : 'text-adm-muted hover:text-adm-ink'}`}>{{ month: labels.calendarMonth, week: labels.calendarWeek, day: labels.calendarDay }[one]}</button>
              ))}
            </div>
          ) : null}
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <FilterChips filters={filtering.filters} set={filtering.set} onClear={() => setQuery(filtering.clear)} />
            <FilterMenus filters={filtering.filters} set={filtering.set} active={filtering.active} />
          </div>
        </div>
      ) : null}

      <div aria-busy={pending || undefined} className={pending ? 'opacity-60 transition-opacity delay-100 duration-150' : ''}>
        {screen.capped ? <Notice>{say(labels.calendarCapped, { many: resource.many, month: name })}</Notice> : null}
        {span === 'month' ? (
          <MonthBody screen={screen} entries={entries} name={name} />
        ) : (
          <>
            {quiet ? <p className="px-4 pb-2 text-[12px] text-adm-muted @xl:px-6">{say(span === 'week' ? labels.calendarNoneWeek : labels.calendarNoneOn, { many: resource.many, period: name, day: name })}</p> : null}
            <div className="hidden @2xl:block"><TimeGrid screen={screen} entries={entries} days={days} period={name} /></div>
            <div className="@2xl:hidden"><DayList screen={screen} entries={entries} days={days} /></div>
          </>
        )}
      </div>
    </div>
  );
}

/** A month as weeks and days; on a narrow page the same entries as a list of days. */
function MonthBody({ screen, entries, name }: { screen: ScreenOf<'calendar'>; entries: readonly Entry[]; name: string }) {
  const { labels, format, frame } = useAdmin();
  const { resource, month } = screen;
  const today = format.dayKey(frame.now);
  const weeks = weeksOf(month, firstWeekday(frame.locale));
  const weekday = new Intl.DateTimeFormat(frame.locale, { weekday: 'short', timeZone: 'UTC' });
  const inMonth = entries.filter((entry) => entry.from.slice(0, 7) <= month && entry.to.slice(0, 7) >= month);

  return (
    <>
      <div className="hidden border-y border-adm-line @2xl:block">
        <div className="grid grid-cols-7 border-b border-adm-line">
          {(weeks[0] ?? []).map((day) => <p key={day} className="adm-label truncate px-2 py-1.5">{weekday.format(new Date(`${day}T12:00:00Z`))}</p>)}
        </div>
        {weeks.map((week) => {
          const placed = placeWeek(week, entries);
          return (
            <div key={week[0]} className="relative grid min-h-[124px] grid-cols-7 grid-rows-[28px_repeat(3,22px)_22px] content-start gap-y-0.5 border-b border-adm-line pb-1 last:border-b-0">
              {week.map((day, c) => (
                <div key={day} aria-hidden="true" className={`absolute inset-y-0 border-r border-adm-line ${c === 6 ? 'border-r-0' : ''} ${day.startsWith(month) ? '' : 'bg-adm-alt'}`} style={{ left: `${(c / 7) * 100}%`, width: `${100 / 7}%` }} />
              ))}
              {week.map((day, c) => (
                <p key={day} className="relative row-start-1 px-1.5 pt-1" style={{ gridColumnStart: c + 1 }}>
                  <time dateTime={day} aria-current={day === today ? 'date' : undefined} aria-label={format.date(day)} className={`inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[12px] leading-none ${day === today ? 'bg-adm-ink font-semibold text-adm-surface' : day.startsWith(month) ? 'text-adm-body' : 'text-adm-muted'}`}>
                    {Number(day.slice(8))}
                  </time>
                </p>
              ))}
              {placed.filter((p) => p.lane < LANES).map((p) => (
                <Chip key={p.entry.id} entry={p.entry} before={p.before} after={p.after} style={{ gridColumn: `${p.column + 1} / span ${p.width}`, gridRowStart: p.lane + 2 }} />
              ))}
              {week.map((day, c) => {
                const here = placed.filter((p) => p.column <= c && p.column + p.width > c);
                const hidden = here.filter((p) => p.lane >= LANES).length;
                if (!hidden) return null;
                return (
                  <div key={day} className="relative min-w-0 px-1" style={{ gridColumnStart: c + 1, gridRowStart: LANES + 2 }}>
                    <Drop
                      label={format.dayName(day)}
                      faceLabel={say(labels.calendarMoreOn, { n: hidden, day: format.date(day) })}
                      face={say(labels.calendarMore, { n: hidden })}
                      faceClass="h-5 max-w-full truncate rounded-adm px-1 text-[12px] leading-none font-medium text-adm-muted hover:bg-adm-sunk hover:text-adm-ink aria-expanded:bg-adm-sunk aria-expanded:text-adm-ink"
                      className="w-72 max-w-[calc(100vw-16px)]"
                    >
                      <p className="px-2 pt-1 pb-1.5 font-medium text-adm-ink">{format.dayName(day)}</p>
                      <ul>{here.map((p) => <li key={p.entry.id}><Plain entry={p.entry} /></li>)}</ul>
                    </Drop>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>

      <div className="border-t border-adm-line @2xl:hidden"><Agenda entries={inMonth} month={month} none={say(labels.calendarNone, { many: resource.many, month: name })} /></div>
    </>
  );
}

/** When it is, in words: for a screen reader, and in the list where the column does not say it. */
function useWhen(): (entry: Entry) => string {
  const { format, labels } = useAdmin();
  return (entry) => (entry.from === entry.to ? (entry.time ?? '') : say(labels.calendarFromTo, { from: format.dateShort(entry.from), to: format.dateShort(entry.to) }));
}

/** An entry in the month: a bar where it lasts for days, a dot and a line of text where it is a moment. */
function Chip({ entry, before, after, style }: { entry: Entry; before: boolean; after: boolean; style: React.CSSProperties }) {
  const { Link, format } = useAdmin();
  const when = useWhen();
  const long = entry.from !== entry.to;
  const inner = (
    <>
      {long ? null : <span aria-hidden="true" className={`size-1.5 shrink-0 rounded-full ${entry.tone === 'neutral' ? 'bg-adm-line-strong' : `bg-current ${toneText[entry.tone]}`}`} />}
      {entry.time && !long ? <span aria-hidden="true" className="hidden font-mono text-[11px] text-adm-muted @4xl:inline">{entry.time}</span> : null}
      <span className="truncate">{entry.title}</span>
      <span className="adm-sr">, {format.date(entry.from)} {when(entry)}, {entry.state}</span>
    </>
  );
  const look = `flex h-full items-center gap-1.5 px-1.5 text-[12px] leading-none text-adm-ink ${long ? `${FILL[entry.tone]} ${before ? '' : 'rounded-l-adm'} ${after ? '' : 'rounded-r-adm'}` : 'rounded-adm'}`;
  return (
    <div className={`relative min-w-0 ${before ? '' : 'pl-1'} ${after ? '' : 'pr-1'}`} style={style}>
      {entry.href ? <Link href={entry.href} title={[entry.title, entry.state].filter(Boolean).join(', ')} className={`${look} hover:bg-adm-sunk focus-visible:-outline-offset-2`}>{inner}</Link> : <span className={look}>{inner}</span>}
    </div>
  );
}

function Plain({ entry }: { entry: Entry }) {
  const { Link } = useAdmin();
  const when = useWhen();
  const inner = (
    <>
      <span aria-hidden="true" className={`size-1.5 shrink-0 rounded-full ${entry.tone === 'neutral' ? 'bg-adm-line-strong' : `bg-current ${toneText[entry.tone]}`}`} />
      <span className="min-w-0 flex-1 truncate text-adm-ink">{entry.title}</span>
      <span className="text-[12px] whitespace-nowrap text-adm-muted">{when(entry) || entry.state}</span>
    </>
  );
  const look = 'flex min-h-8 items-center gap-2 rounded-[calc(var(--adm-radius)*0.75)] px-2 pointer-coarse:min-h-11';
  return entry.href ? <Link href={entry.href} className={`${look} hover:bg-adm-sunk focus-visible:-outline-offset-2`}>{inner}</Link> : <span className={look}>{inner}</span>;
}

/** The month on a phone: only the days on which something is. */
function Agenda({ entries, month, none }: { entries: readonly Entry[]; month: string; none: string }) {
  const { format, Link } = useAdmin();
  const when = useWhen();
  if (entries.length === 0) return <Empty title={none} />;
  // What began earlier stands on the month's first day.
  const dayOf = (entry: Entry) => (entry.from < `${month}-01` ? `${month}-01` : entry.from);
  const days = [...new Set(entries.map(dayOf))].sort();
  return days.map((day) => (
    <section key={day} className="border-b border-adm-line">
      <h3 className="sticky top-(--adm-top,0px) z-10 bg-adm-alt px-4 py-1.5 text-[12px] font-medium text-adm-body">{format.dayName(day)}</h3>
      <ul>
        {entries.filter((entry) => dayOf(entry) === day).map((entry) => (
          <li key={entry.id} className="relative flex min-h-12 items-center gap-3 border-t border-adm-line px-4 py-2">
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium text-adm-ink">{entry.href ? <Link href={entry.href} className="after:absolute after:inset-0 after:content-['']">{entry.title}</Link> : entry.title}</span>
              {when(entry) ? <span className="block text-[12px] leading-4 text-adm-muted">{when(entry)}</span> : null}
            </span>
            {entry.state ? <Tag tone={entry.tone}>{entry.state}</Tag> : null}
          </li>
        ))}
      </ul>
    </section>
  ));
}
