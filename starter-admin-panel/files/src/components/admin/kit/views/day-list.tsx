'use client';

import type { ScreenOf } from '../frame';
import { Cell } from '../ui/cell';
import { useAdmin } from '../ui/context';
import { Empty, Tag } from '../ui/primitives';
import type { Entry } from './entries';
import { noon, useDayNames } from './entries';
import { placeDay, touchesDay } from './hours';
import { say } from './say';

/**
 * A phone reads a day as a list, one entry to a line, in the order of the day: time, name, then what the page names under
 * it (address, telephone, what was booked), each on its own line. A week is this with a strip of its seven days above.
 */
export function DayList({ screen, entries, days }: { screen: ScreenOf<'calendar'>; entries: readonly Entry[]; days: readonly string[] }) {
  const { labels, format, frame, Link, setQuery } = useAdmin();
  const names = useDayNames(frame.locale);
  const { resource, span, day } = screen;
  const today = format.dayKey(frame.now);

  // The entries that touch the day, in the order they start; the whole-day ones first.
  const whole = entries.filter((entry) => entry.allDay && entry.from <= day && entry.to >= day);
  const timed = placeDay(day, frame.timeZone, entries.filter((entry) => !entry.allDay), { from: 0, to: 24 }, 0)
    .map((block) => block.entry)
    .sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
  const counts = new Map(days.map((one) => [one, entries.filter((entry) => (entry.allDay ? entry.from <= one && entry.to >= one : touchesDay(entry, one, frame.timeZone))).length]));
  const count = (one: string): number => counts.get(one) ?? 0;

  return (
    <div>
      {span === 'week' ? (
        <nav aria-label={labels.calendarStrip} className="grid grid-cols-7 border-t border-adm-line">
          {days.map((one) => {
            const here = one === day;
            return (
              <button
                key={one} type="button" aria-pressed={here} aria-current={one === today ? 'date' : undefined}
                onClick={() => setQuery({ day: one })}
                className={`flex min-h-14 flex-col items-center justify-center gap-0.5 border-b-2 focus-visible:-outline-offset-2 ${here ? 'border-adm-brand' : 'border-transparent'}`}
              >
                <span className="adm-label">{names.weekday.format(noon(one))}</span>
                <span className={`inline-flex h-6 min-w-6 items-center justify-center rounded-full px-1 text-[13px] leading-none ${one === today ? 'bg-adm-ink font-semibold text-adm-surface' : here ? 'font-semibold text-adm-ink' : 'text-adm-body'}`}>{Number(one.slice(8))}</span>
                <span aria-hidden="true" className={`size-1 rounded-full ${count(one) ? 'bg-adm-muted' : 'bg-transparent'}`} />
                <span className="adm-sr">{say(labels.calendarStripCount, { n: count(one), many: resource.many })}</span>
              </button>
            );
          })}
        </nav>
      ) : null}
      <div className="border-t border-adm-line">
        {whole.length + timed.length === 0 ? <Empty title={say(labels.calendarNoneOn, { many: resource.many, day: names.day.format(noon(day)) })} /> : null}
        <ul>
          {[...whole, ...timed].map((entry) => (
            <li key={entry.id} className="relative grid grid-cols-[4.25rem_minmax(0,1fr)] gap-x-3 border-b border-adm-line px-4 py-3 last:border-b-0" data-entry={entry.id}>
              <p className="text-[13px] leading-5 font-medium text-adm-ink">
                {entry.allDay ? <span className="text-[12px] font-normal text-adm-muted">{labels.calendarAllDay}</span> : format.time(entry.start)}
                {!entry.allDay && entry.end ? <span className="block text-[12px] leading-4 font-normal text-adm-muted">{format.time(entry.end)}</span> : null}
              </p>
              <div className="min-w-0">
                <p className="flex items-start gap-2">
                  <span className="min-w-0 flex-1 text-[14px] leading-5 font-medium break-words text-adm-ink">
                    {entry.href ? <Link href={entry.href} className="after:absolute after:inset-0 after:content-['']">{entry.title}</Link> : entry.title}
                  </span>
                  {entry.state ? <Tag tone={entry.tone}>{entry.state}</Tag> : null}
                </p>
                {entry.who ? <p className="text-[12px] leading-5 text-adm-muted">{entry.who}</p> : null}
                <ul className="mt-0.5 space-y-0.5 text-[13px] leading-5 text-adm-body">
                  {entry.meta.map((one) => <li key={one.field.key} className="min-w-0 break-words"><Cell field={one.field} row={entry.row} /></li>)}
                </ul>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
