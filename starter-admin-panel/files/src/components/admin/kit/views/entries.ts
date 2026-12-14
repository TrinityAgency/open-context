'use client';

import { useMemo } from 'react';

import type { Field, Scalar, Tone } from '../admin-types';
import type { ScreenOf, ScreenRow } from '../frame';
import { cellText } from '../ui/cell';
import { useAdmin } from '../ui/context';

/** One row of a calendar page as every span draws it. `from` and `to` are days, for the month; the rest is for the hours. */
export type Entry = {
  id: string;
  row: ScreenRow;
  href: string | null;
  title: string;
  tone: Tone;
  state: string;
  /** Days of the admin's zone. */
  from: string;
  to: string;
  /** The time of the start, when the start has one. */
  time: string | null;
  /** As the row holds them: a moment, or a bare date for a whole day. */
  start: string;
  end: string | null;
  allDay: boolean;
  /** Whose it is: the value of the page's `laneKey`, '' for nobody or no such key; and that person's name, '' where the page names one person or none. */
  lane: string;
  who: string;
  /** It waits for somebody (the page's `waiting`). */
  waiting: boolean;
  /** Minutes blocked before and after (set-up, travel, clearing). */
  before: number;
  after: number;
  /** What the page writes under the title: the field and what it says. */
  meta: { field: Field; text: string }[];
};

const minutes = (value: unknown): number => (typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : 0);

/** The rows of a calendar screen as entries, in the order of their day and time. */
export function useEntries(screen: ScreenOf<'calendar'>): Entry[] {
  const { labels, format } = useAdmin();
  const { page, resource, rows } = screen;
  return useMemo(() => {
    const field = (key: string | undefined) => resource.fields.find((f) => f.key === key);
    const [title, start, state] = [field(page.titleKey), field(page.startKey), field(page.toneKey)];
    const people = field(page.laneKey)?.options ?? [];
    const meta = (page.meta ?? []).flatMap((key) => field(key) ?? []);
    return rows
      .flatMap((row): Entry[] => {
        const at = row.row[page.startKey];
        if (typeof at !== 'string' || !at) return [];
        const until = page.endKey ? row.row[page.endKey] : null;
        const from = format.dayKey(at);
        const to = typeof until === 'string' && until ? format.dayKey(until) : from;
        const lane = page.laneKey ? row.row[page.laneKey] : null;
        return [{
          id: row.row.id, row, from, to: to < from ? from : to, href: row.href,
          title: title ? cellText(title, row.row, format, labels) : row.row.id,
          time: start?.kind === 'datetime' ? format.time(at) : null,
          tone: state?.options?.find((option) => option.value === row.row[state.key])?.tone ?? 'neutral',
          state: state ? cellText(state, row.row, format, labels) : '',
          start: at, end: typeof until === 'string' && until ? until : null,
          allDay: start?.kind !== 'datetime' || at.length <= 10,
          lane: typeof lane === 'string' ? lane : '',
          who: people.length > 1 && typeof lane === 'string' ? (people.find((option) => option.value === lane)?.label ?? lane) : '',
          waiting: page.waiting !== undefined && page.waiting.in.includes(row.row[page.waiting.key] as Scalar),
          before: minutes(page.blockedFromKey && row.row[page.blockedFromKey]), after: minutes(page.blockedToKey && row.row[page.blockedToKey]),
          meta: meta.flatMap((one) => (row.row[one.key] === null || row.row[one.key] === undefined || row.row[one.key] === '' ? [] : [{ field: one, text: cellText(one, row.row, format, labels) }])),
        }];
      })
      .sort((a, b) => a.from.localeCompare(b.from) || (a.time ?? '').localeCompare(b.time ?? ''));
  }, [rows, page, resource, format, labels]);
}

/** How a day is named in a heading, and a weekday in a head. */
export function useDayNames(locale: string): { day: Intl.DateTimeFormat; weekday: Intl.DateTimeFormat; clock: (minute: number) => string } {
  return useMemo(() => {
    const clock = new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' });
    return {
      day: new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }),
      weekday: new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' }),
      clock: (minute: number) => clock.format(new Date(Date.UTC(2000, 0, 1, 0, minute))),
    };
  }, [locale]);
}

/** A bare day as a date to hand to those formats: noon, so no zone moves it. */
export const noon = (day: string): Date => new Date(`${day}T12:00:00Z`);
