'use client';

import { useState } from 'react';

import type { ScreenOf } from '../frame';
import { useAdmin } from '../ui/context';
import { Button, Empty, Initials, toneText } from '../ui/primitives';
import { say } from './say';
import { SearchBox } from './search-box';

type FeedScreen = ScreenOf<'feed'>;
type Entry = FeedScreen['entries'][number];

/** Everything about the question asked except the page: while it stays the same, older pages are added below. */
const questionOf = ({ search, where }: FeedScreen['query']): string => JSON.stringify([search ?? '', where ?? null]);

/** What happened, newest first, a day at a time. */
export function FeedView({ screen }: { screen: FeedScreen }) {
  const { address, labels, format, pending, setQuery } = useAdmin();
  const { page, query, total } = screen;
  const size = query.size ?? 50;
  const current = query.page ?? 1;
  const question = questionOf(query);

  // The address brings one page at a time; what was read before it stays above it.
  const [kept, setKept] = useState<{ question: string; from: FeedScreen['entries']; entries: readonly Entry[] }>({ question, from: screen.entries, entries: screen.entries });
  if (kept.from !== screen.entries) {
    const before = kept.question === question && current > 1 ? kept.entries : [];
    const fresh = new Set(screen.entries.map((entry) => entry.id));
    setKept({ question, from: screen.entries, entries: [...before.filter((entry) => !fresh.has(entry.id)), ...screen.entries].sort((a, b) => Date.parse(b.at) - Date.parse(a.at)) });
  }
  const entries = kept.entries;
  const days = [...new Set(entries.map((entry) => format.dayKey(entry.at)))];
  const complete = current * size >= total;
  const asked = Boolean(address.query.q);

  return (
    <div className="@container border-t border-adm-line">
      <div className="flex min-h-12 items-center gap-2 border-b border-adm-line px-4 py-2 pointer-coarse:min-h-14 @xl:px-6">
        <SearchBox label={labels.feedSearch} onDown={() => {}} />
      </div>
      {entries.length === 0 ? (
        <div className="border-b border-adm-line">
          {asked
            ? <Empty title={labels.feedNoMatch} text={labels.listNoMatchText}><Button onClick={() => setQuery({ q: null })}>{labels.listClear}</Button></Empty>
            : <Empty title={page.empty.title} text={page.empty.text} />}
        </div>
      ) : (
        <>
          <div aria-busy={pending || undefined}>
            {days.map((day) => (
              <section key={day} aria-label={format.dayName(day)}>
                <h2 className="sticky top-(--adm-top,0px) z-10 border-b border-adm-line bg-adm-alt px-4 py-1.5 text-[12px] leading-5 font-medium text-adm-body @xl:px-6">{format.dayName(day)}</h2>
                <ol>{entries.filter((entry) => format.dayKey(entry.at) === day).map((entry) => <Line key={entry.id} entry={entry} />)}</ol>
              </section>
            ))}
          </div>
          <div className="flex min-h-14 items-center gap-3 px-4 py-3 @xl:px-6">
            {complete ? null : <Button busy={pending} onClick={() => setQuery({ page: String(current + 1) })}>{labels.feedMore}</Button>}
            {current > 1 && entries.length < current * size && !complete ? <Button tone="quiet" onClick={() => setQuery({ page: null })}>{labels.feedNewest}</Button> : null}
            <p role="status" className="text-[12px] text-adm-muted">{complete && entries.length >= total ? labels.feedEnd : say(labels.feedShown, { n: format.number(entries.length), total: format.number(total) })}</p>
          </div>
        </>
      )}
    </div>
  );
}

type Target = { id: string; title: string; href: string | null };
type Piece = string | Target;

/** "Refunded SW-1058" with the record's name as the link, so it is not said twice. Records it does not name come after. */
function pieces(summary: string, targets: readonly Target[]): { sentence: Piece[]; others: Target[] } {
  let sentence: Piece[] = [summary];
  const others: Target[] = [];
  for (const target of targets) {
    let found = false;
    sentence = sentence.flatMap((piece): Piece[] => {
      const at = typeof piece === 'string' && target.title && !found ? piece.indexOf(target.title) : -1;
      // "SW-10" is not the order that "SW-105" names.
      if (typeof piece !== 'string' || at < 0 || /^[\p{L}\p{N}]/u.test(piece.slice(at + target.title.length))) return [piece];
      found = true;
      return [piece.slice(0, at), target, piece.slice(at + target.title.length)].filter((part) => part !== '');
    });
    if (!found) others.push(target);
  }
  return { sentence, others };
}

/** When, who, and what was done to which record. */
function Line({ entry }: { entry: Entry }) {
  const { format, Link } = useAdmin();
  const { sentence, others } = pieces(entry.summary, entry.targets.map((target, i) => ({ ...target, href: entry.hrefs[i] ?? null })));
  const name = (target: Target, key: number) => target.href
    ? <Link key={key} href={target.href} className="underline decoration-adm-line-strong underline-offset-[3px] hover:decoration-current">{target.title}</Link>
    : <span key={key}>{target.title}</span>;
  return (
    <li className="grid grid-cols-[40px_7px_minmax(0,1fr)_auto] gap-x-3 border-b border-adm-line px-4 py-2.5 leading-5 @xl:px-6 @3xl:grid-cols-[40px_7px_minmax(0,176px)_minmax(0,1fr)_auto]">
      <time dateTime={entry.at} title={`${format.date(entry.at)}, ${format.time(entry.at)}`} className="font-mono text-[12px] whitespace-nowrap text-adm-muted">{format.time(entry.at)}</time>
      <span aria-hidden="true" className={`mt-[7px] size-[7px] rounded-full ${entry.tone === 'neutral' ? 'bg-adm-line-strong' : `bg-current ${toneText[entry.tone]}`}`} />
      <p className="flex min-w-0 items-center gap-2"><Initials name={entry.userName} /><span className="truncate font-medium text-adm-ink">{entry.userName}</span></p>
      <div className="col-span-2 col-start-3 row-start-2 min-w-0 @3xl:col-span-1 @3xl:col-start-4 @3xl:row-start-1">
        <p className="break-words text-adm-ink">{sentence.map((piece, i) => (typeof piece === 'string' ? piece : name(piece, i)))}</p>
        {others.length ? <p className="flex flex-wrap gap-x-3 text-adm-muted">{others.map(name)}</p> : null}
      </div>
      <p className="col-start-4 row-start-1 truncate text-[12px] text-adm-muted @3xl:col-start-5">{entry.moduleTitle}</p>
    </li>
  );
}
