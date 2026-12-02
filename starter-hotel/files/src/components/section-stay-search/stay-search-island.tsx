'use client';

import { useEffect, useId, useRef, useState, useSyncExternalStore, type FormEvent } from 'react';
import type { StaySearchLabels } from './labels';
import { checkStay, formatStayDate, localIsoDate, type StayCheck, type StaySearchDateFormat } from './stay-dates';

type Field = 'arrival' | 'departure';
type Problem = { check: Exclude<StayCheck, 'ok'>; field: Field };

type StaySearchFormProps = {
  /** The engine's address without its query. */
  url: string;
  /** The action's query, then the fixed parameters, each sent as a hidden input before the fields. */
  params: [string, string][];
  fields: { arrival: string; departure: string; adults: string; children?: string; room?: string };
  dateFormat: StaySearchDateFormat;
  /** The room choice; drawn only when `fields.room` is set too. */
  rooms?: { value: string; label: string }[];
  /** Each guest count's first value and its highest; `children` only when `fields.children` is set. */
  guests: { adults: { value: number; max: number }; children?: { value: number; max: number } };
  /** The hotel's time zone: "today" is its date. Absent: the guest's own. */
  timeZone?: string;
  newTab: boolean;
  labels: StaySearchLabels;
  layout: 'bar' | 'stacked';
};

const INK = 'text-[var(--oc-ink,oklch(20.5%_0_none))]';
const BODY_FONT = 'font-[family-name:var(--oc-font-body)]';
const FOCUS =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--oc-focus,oklch(20.5%_0_none))]';
const LABEL = `m-0 block text-sm font-medium ${INK}`;
// a fixed height (the field's own: a line of text-base, its padding and border): preflight takes the date input's
// inner padding away and the browser's own sheet keeps it, and an empty date input on some phones draws no text
const FIELD = `m-0 mt-1.5 box-border block h-[2.625rem] w-full min-w-0 appearance-none rounded-[calc(var(--oc-radius,0.25rem)*1.5)] border border-solid border-[var(--oc-line-strong,oklch(87%_0_none))] bg-[var(--oc-surface,#fff)] px-3 py-2 ${BODY_FONT} text-base ${INK} aria-invalid:border-[var(--oc-ink,oklch(20.5%_0_none))] ${FOCUS}`;
const SELECT = `${FIELD} cursor-pointer pr-9`;
const BUTTON = `m-0 box-border inline-flex min-h-[2.625rem] w-full max-w-full cursor-pointer appearance-none items-center justify-center gap-2 rounded-[calc(var(--oc-radius,0.25rem)*1.5)] border border-solid border-[var(--oc-brand,oklch(20.5%_0_none))] bg-[var(--oc-brand,oklch(20.5%_0_none))] px-5 py-2 text-center ${BODY_FONT} text-sm font-medium wrap-anywhere text-[var(--oc-on-brand,#fff)] hover:border-[var(--oc-brand-hover,oklch(37.1%_0_none))] hover:bg-[var(--oc-brand-hover,oklch(37.1%_0_none))] ${FOCUS}`;
const MESSAGE = `m-0 mt-3 text-sm font-medium empty:mt-0 ${INK}`;

// bar: one row where the width allows (each cell grows from its basis), wrapping where it does not; stacked: one
// column of fields, the button at its own width
const ROW: Record<StaySearchFormProps['layout'], string> = {
  bar: 'flex flex-wrap items-end gap-4',
  stacked: 'grid max-w-md grid-cols-1 gap-5',
};
const CELL: Record<StaySearchFormProps['layout'], { date: string; guests: string; room: string; button: string }> = {
  bar: {
    date: 'm-0 min-w-0 flex-[1_1_10rem]',
    guests: 'm-0 min-w-0 flex-[1_1_7rem]',
    room: 'm-0 min-w-0 flex-[2_1_12rem]',
    button: 'm-0 min-w-0 flex-[1_1_10rem]',
  },
  stacked: { date: 'm-0 min-w-0', guests: 'm-0 min-w-0', room: 'm-0 min-w-0', button: 'm-0 min-w-0 sm:justify-self-start' },
};

function Chevron() {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`pointer-events-none absolute right-3 bottom-3 block size-4 ${INK}`}
    >
      <path d="m5 8 5 5 5-5" />
    </svg>
  );
}

/** The mark beside the button's text when the engine opens in a new tab (the button's name says it in words). */
function NewTab() {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="block size-4 shrink-0"
    >
      <path d="M8 4H4v12h12v-4M11 3h6v6M17 3l-8 8" />
    </svg>
  );
}

// true once the island runs in the browser, false on the server and while the page hydrates (no store to watch)
const subscribe = () => () => {};
const inBrowser = () => true;
const onServer = () => false;

const range = (from: number, to: number) => Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i);

/**
 * The stay search's form. Client island: before it runs (and without JavaScript) it is a plain GET form whose date
 * inputs send ISO dates under the engine's names and the browser checks that both are filled. Once it runs, it checks
 * the stay on submit (`checkStay` against the guest's own date): a problem stops the submit, its message is tied to the
 * field by `aria-describedby` and the field takes focus. For an engine that wants another date format, the visible
 * date inputs lose their names and hidden inputs carry the dates in that format. An empty room choice is then not
 * sent either.
 */
export function StaySearchForm({ url, params, fields, dateFormat, rooms, guests, timeZone, newTab, labels: l, layout }: StaySearchFormProps) {
  const id = useId();
  const ready = useSyncExternalStore(subscribe, inBrowser, onServer);
  const [problem, setProblem] = useState<Problem | null>(null);
  const arrivalRef = useRef<HTMLInputElement>(null);
  const departureRef = useRef<HTMLInputElement>(null);
  const arrivalOut = useRef<HTMLInputElement>(null);
  const departureOut = useRef<HTMLInputElement>(null);
  const roomRef = useRef<HTMLSelectElement>(null);

  useEffect(() => {
    if (problem) (problem.field === 'arrival' ? arrivalRef : departureRef).current?.focus();
  }, [problem]);

  const convert = ready && dateFormat !== 'YYYY-MM-DD';
  const messageId = `${id}-message`;
  const cell = CELL[layout];

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    const arrival = arrivalRef.current?.value ?? '';
    const departure = departureRef.current?.value ?? '';
    const check = checkStay(arrival, departure, localIsoDate(new Date(), timeZone));
    if (check !== 'ok') {
      event.preventDefault();
      const field: Field =
        check === 'arrival-past' ? 'arrival' : check === 'departure-not-after' ? 'departure' : arrival ? 'departure' : 'arrival';
      setProblem({ check, field });
      return;
    }
    setProblem(null);
    if (convert && arrivalOut.current && departureOut.current) {
      arrivalOut.current.value = formatStayDate(arrival, dateFormat);
      departureOut.current.value = formatStayDate(departure, dateFormat);
    }
    // "Any room" sends no room; read at submit, so a choice the browser restored counts too
    const select = roomRef.current;
    if (select && fields.room) {
      if (select.value) select.setAttribute('name', fields.room);
      else select.removeAttribute('name');
    }
  }

  const message = problem
    ? { missing: l.missing, 'arrival-past': l.arrivalPast, 'departure-not-after': l.departureNotAfter }[problem.check]
    : null;
  const wired = (field: Field) =>
    problem?.field === field ? { 'aria-invalid': true as const, 'aria-describedby': messageId } : {};

  const dateCell = (field: Field, ref: typeof arrivalRef, out: typeof arrivalOut) => (
    <div className={cell.date}>
      <label htmlFor={`${id}-${field}`} className={LABEL}>
        {l[field]}
      </label>
      <input
        ref={ref}
        id={`${id}-${field}`}
        type="date"
        name={convert ? undefined : fields[field]}
        required
        {...wired(field)}
        className={FIELD}
      />
      {/* no value or defaultValue: the submit handler writes the date, and React, owning none, keeps it through the
          re-render that clears a message before the browser reads the form */}
      {convert ? <input ref={out} type="hidden" name={fields[field]} /> : null}
    </div>
  );

  const guestCell = (key: 'adults' | 'children', name: string, from: number, count: { value: number; max: number }) => (
    <div className={cell.guests}>
      <label htmlFor={`${id}-${key}`} className={LABEL}>
        {l[key]}
      </label>
      <div className="relative m-0">
        <select id={`${id}-${key}`} name={name} defaultValue={String(count.value)} className={SELECT}>
          {range(from, count.max).map((n) => (
            <option key={n} value={String(n)}>
              {n}
            </option>
          ))}
        </select>
        <Chevron />
      </div>
    </div>
  );

  return (
    <form
      method="get"
      action={url}
      target={newTab ? '_blank' : undefined}
      rel={newTab ? 'noopener' : undefined}
      noValidate={ready}
      onSubmit={onSubmit}
      className="m-0"
    >
      {params.map(([name, value], i) => (
        <input key={`${i}-${name}`} type="hidden" name={name} value={value} />
      ))}
      <div className={ROW[layout]}>
        {dateCell('arrival', arrivalRef, arrivalOut)}
        {dateCell('departure', departureRef, departureOut)}
        {guestCell('adults', fields.adults, 1, guests.adults)}
        {fields.children && guests.children ? guestCell('children', fields.children, 0, guests.children) : null}
        {fields.room && rooms?.length ? (
          <div className={cell.room}>
            <label htmlFor={`${id}-room`} className={LABEL}>
              {l.room}
            </label>
            <div className="relative m-0">
              <select
                ref={roomRef}
                id={`${id}-room`}
                name={fields.room}
                defaultValue=""
                className={SELECT}
              >
                <option value="">{l.anyRoom}</option>
                {rooms.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
              <Chevron />
            </div>
          </div>
        ) : null}
        <div className={cell.button}>
          <button type="submit" aria-label={newTab ? `${l.submit} (${l.newTab})` : undefined} className={BUTTON}>
            {l.submit}
            {newTab ? <NewTab /> : null}
          </button>
        </div>
      </div>
      <p id={messageId} data-stay-message aria-live="polite" className={MESSAGE}>
        {message}
      </p>
    </form>
  );
}
