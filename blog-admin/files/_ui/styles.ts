// The dashboard's classes, on the design-token contract only (every colour, radius and font a token with its
// default). Every element sets the margins, padding, borders, fonts and line heights it relies on, so it looks the same
// with and without Tailwind's preflight.
export const FOCUS =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--oc-focus,oklch(20.5%_0_none))]';
export const BODY_FONT = 'font-[family-name:var(--oc-font-body)]';
export const HEADING_FONT = 'font-[family-name:var(--oc-font-heading)]';

export const PAGE = `m-0 box-border min-h-screen bg-[var(--oc-surface,#fff)] ${BODY_FONT} text-[var(--oc-ink,oklch(20.5%_0_none))]`;
export const MAIN = 'm-0 mx-auto box-border block w-full max-w-5xl px-4 py-8 outline-none sm:px-6';
export const H1 = `m-0 ${HEADING_FONT} text-2xl font-bold text-[var(--oc-ink,oklch(20.5%_0_none))] wrap-anywhere`;
export const H2 = `m-0 ${HEADING_FONT} text-lg font-semibold text-[var(--oc-ink,oklch(20.5%_0_none))] wrap-anywhere`;
export const TEXT = 'm-0 text-base text-[var(--oc-ink-body,oklch(37.1%_0_none))] wrap-anywhere';
export const SMALL = 'm-0 text-sm text-[var(--oc-ink-muted,oklch(43.9%_0_none))] wrap-anywhere';
export const LINK = `rounded-[var(--oc-radius,0.25rem)] text-[var(--oc-ink,oklch(20.5%_0_none))] underline underline-offset-2 hover:text-[var(--oc-ink-body,oklch(37.1%_0_none))] ${FOCUS}`;

export const LABEL = 'm-0 block text-sm font-medium text-[var(--oc-ink,oklch(20.5%_0_none))]';
export const HINT = 'm-0 mt-1 text-sm text-[var(--oc-ink-muted,oklch(43.9%_0_none))]';
export const FIELD = `m-0 mt-1.5 box-border block w-full min-w-0 appearance-none rounded-[calc(var(--oc-radius,0.25rem)*1.5)] border border-solid border-[var(--oc-line-strong,oklch(87%_0_none))] bg-[var(--oc-surface,#fff)] px-3 py-2 ${BODY_FONT} text-base text-[var(--oc-ink,oklch(20.5%_0_none))] aria-invalid:border-[var(--oc-ink,oklch(20.5%_0_none))] read-only:bg-[var(--oc-surface-sunk,oklch(97%_0_none))] ${FOCUS}`;
export const AREA = `${FIELD} resize-y leading-6`;
export const CHECK = `m-0 box-border size-4 shrink-0 accent-[var(--oc-brand,oklch(20.5%_0_none))] ${FOCUS}`;
export const CHECK_ROW = 'm-0 flex items-center gap-2 text-sm text-[var(--oc-ink,oklch(20.5%_0_none))]';
export const ERROR = 'm-0 mt-1.5 text-sm font-semibold text-[var(--oc-ink,oklch(20.5%_0_none))] wrap-anywhere';
export const FIELDSET = 'm-0 box-border min-w-0 rounded-[calc(var(--oc-radius,0.25rem)*2)] border border-solid border-[var(--oc-line,oklch(92.2%_0_none))] px-4 pt-2 pb-4';
export const LEGEND = 'm-0 px-1 text-sm font-medium text-[var(--oc-ink,oklch(20.5%_0_none))]';

const BUTTON = `m-0 box-border inline-flex min-h-10 max-w-full cursor-pointer appearance-none items-center justify-center rounded-[calc(var(--oc-radius,0.25rem)*1.5)] border border-solid px-4 py-2 text-center ${BODY_FONT} text-sm font-medium wrap-anywhere no-underline disabled:cursor-wait disabled:opacity-60 ${FOCUS}`;
export const PRIMARY = `${BUTTON} border-[var(--oc-brand,oklch(20.5%_0_none))] bg-[var(--oc-brand,oklch(20.5%_0_none))] text-[var(--oc-on-brand,#fff)] hover:bg-[var(--oc-brand-hover,oklch(37.1%_0_none))]`;
export const SECONDARY = `${BUTTON} border-[var(--oc-line-strong,oklch(87%_0_none))] bg-[var(--oc-surface,#fff)] text-[var(--oc-ink,oklch(20.5%_0_none))] hover:bg-[var(--oc-surface-sunk,oklch(97%_0_none))]`;
export const SMALL_BUTTON = `m-0 box-border inline-flex min-h-8 cursor-pointer appearance-none items-center rounded-[var(--oc-radius,0.25rem)] border border-solid border-[var(--oc-line-strong,oklch(87%_0_none))] bg-[var(--oc-surface,#fff)] px-2.5 py-1 ${BODY_FONT} text-sm text-[var(--oc-ink,oklch(20.5%_0_none))] hover:bg-[var(--oc-surface-sunk,oklch(97%_0_none))] ${FOCUS}`;

export const NOTICE = 'm-0 box-border rounded-[calc(var(--oc-radius,0.25rem)*1.5)] border border-solid border-[var(--oc-line-strong,oklch(87%_0_none))] bg-[var(--oc-surface-sunk,oklch(97%_0_none))] px-4 py-3 text-sm text-[var(--oc-ink,oklch(20.5%_0_none))]';
export const CHIP = 'm-0 inline-block rounded-full bg-[var(--oc-surface-sunk,oklch(97%_0_none))] px-2.5 py-0.5 text-sm text-[var(--oc-ink,oklch(20.5%_0_none))]';
export const LIST = 'm-0 list-none p-0';
