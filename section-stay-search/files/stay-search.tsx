import { useId } from 'react';
import { STAY_SEARCH_LABELS, type StaySearchLabels } from './labels';
import { StaySearchForm } from './stay-search-island';
import { assertTimeZone, splitAction, type StaySearchDateFormat } from './stay-dates';

export { checkStay, formatStayDate, localIsoDate, splitAction, type StayCheck, type StaySearchDateFormat } from './stay-dates';

/** The stay search's layouts, named as in the kit's layout vocabulary. */
export type StaySearchLayout = 'bar' | 'stacked';

export type StaySearchProps = {
  /** The booking engine's search address, https only. Its query is sent as hidden inputs (a GET form drops it). */
  action: string;
  /** The engine's parameter names: `children` and `room` draw their fields only when you name them. */
  fields: { arrival: string; departure: string; adults: string; children?: string; room?: string };
  /** The date format the engine reads. Default: `'YYYY-MM-DD'`, what a date input sends anyway. */
  dateFormat?: StaySearchDateFormat;
  /** Fixed parameters the engine needs (a hotel id, a language), sent after the action's own query. */
  hidden?: Record<string, string>;
  /** The room choice, drawn only when `fields.room` is set: each value is the engine's code for the room. */
  rooms?: { value: string; label: string }[];
  /** The guest counts the form starts at. Default: 2 adults, 0 children. */
  defaults?: { adults?: number; children?: number };
  /** The highest guest counts on offer. Default: 10 adults, 10 children. */
  max?: { adults?: number; children?: number };
  /**
   * The hotel's time zone (an IANA name, e.g. `Europe/Berlin`; `hotel-context` holds it as `hotel.timezone`): "today"
   * is then the hotel's, so a guest whose clock is already a day ahead can still book tonight. Without it, the guest's
   * own date. A name that is no time zone throws at render.
   */
  timeZone?: string;
  /** Opens the engine in a new tab; the button then says so to screen readers. */
  newTab?: boolean;
  /** The section's heading. Default: the `title` label ("Check availability"). */
  title?: string;
  /** `bar` (the default): one row where the width allows. `stacked`: one field under another. */
  layout?: StaySearchLayout;
  id?: string;
  className?: string;
  /** The fixed strings; pass `STAY_SEARCH_LABELS_DE` from `./labels.de` for German. */
  labels?: Partial<StaySearchLabels>;
};

// Design tokens (Open Context token contract v1): each reads the project's design system once its stylesheet is
// loaded, and falls back to the kit's neutral look when none is.
const INK = 'text-[var(--oc-ink,oklch(20.5%_0_none))]';
const HEADING_FONT = 'font-[family-name:var(--oc-font-heading)]';
const ROOT: Record<StaySearchLayout, string> = {
  bar: `box-border px-6 py-8 bg-[var(--oc-surface-sunk,oklch(97%_0_none))] ${INK}`,
  stacked: `box-border px-6 py-16 ${INK}`,
};
const HEADING: Record<StaySearchLayout, string> = {
  bar: 'sr-only',
  stacked: `m-0 mb-8 text-3xl font-semibold tracking-tight ${HEADING_FONT}`,
};

const whole = (n: number | undefined, fallback: number) => (Number.isFinite(n) ? Math.floor(n as number) : fallback);
const clamp = (n: number, lo: number, hi: number) => Math.min(Math.max(n, lo), hi);

/**
 * Arrival, departure and guests, sent to the hotel's own booking engine as a plain GET form. Server component: the
 * form is the client island in `stay-search-island.tsx`. Nothing is requested from the engine before the guest
 * submits; submitting navigates there (in a new tab with `newTab`). Throws when `action` is not https.
 */
export function StaySearch({
  action,
  fields,
  dateFormat = 'YYYY-MM-DD',
  hidden,
  rooms,
  defaults,
  max,
  timeZone,
  newTab = false,
  title,
  layout = 'bar',
  id,
  className,
  labels,
}: StaySearchProps) {
  const headingId = useId();
  const l: StaySearchLabels = { ...STAY_SEARCH_LABELS, ...labels };
  const { url, params } = splitAction(action);
  if (timeZone) assertTimeZone(timeZone);
  const maxAdults = Math.max(1, whole(max?.adults, 10));
  const maxChildren = Math.max(0, whole(max?.children, 10));
  const guests = {
    adults: { value: clamp(whole(defaults?.adults, 2), 1, maxAdults), max: maxAdults },
    children: fields.children
      ? { value: clamp(whole(defaults?.children, 0), 0, maxChildren), max: maxChildren }
      : undefined,
  };

  return (
    <section id={id} aria-labelledby={headingId} data-layout={layout} className={`${ROOT[layout]} ${className ?? ''}`.trim()}>
      <div className="mx-auto max-w-5xl wrap-break-word">
        <h2 id={headingId} className={HEADING[layout]}>
          {title ?? l.title}
        </h2>
        <StaySearchForm
          url={url}
          params={[...params, ...Object.entries(hidden ?? {})]}
          fields={fields}
          dateFormat={dateFormat}
          rooms={fields.room ? rooms : undefined}
          guests={guests}
          timeZone={timeZone}
          newTab={newTab}
          labels={l}
          layout={layout}
        />
      </div>
    </section>
  );
}
