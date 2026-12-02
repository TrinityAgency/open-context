import { useId, type ReactNode } from 'react';
import { CONTENT } from './content';
import { ACCESSIBILITY_LABELS, type AccessibilityLabels } from './labels';
import { ACCESSIBILITY_LABELS_DE } from './labels.de';
import { LegalText } from './legal-text';
import { splitPlaceholders } from './placeholders';

/** The owner's word on how far the site conforms, after an assessment. */
export type ConformanceStatus = 'full' | 'partial' | 'none';

export type AccessibilityContent = {
  title: string;
  /** The date of the last update, `YYYY-MM-DD` (or a `[[…]]` placeholder until you have one). */
  updated: string;
  status: ConformanceStatus;
  /** The standard the status refers to, e.g. `WCAG 2.1 level AA and EN 301 549`. */
  standard: string;
  /** When (`YYYY-MM-DD`, or a placeholder) and how the site was assessed. */
  assessment: { date: string; method: string };
  /** What does not yet conform: each names its part, third-party parts too (a booking engine, a map, payment). */
  limitations: { part: string; text: string }[];
  /** Other ways to get the same service. */
  alternatives: string[];
  /** Where to report a barrier, at least one of the two, and how soon you answer. */
  feedback: { email?: string; phone?: string; response: string };
  /** Where a visitor turns when your answer does not satisfy them. */
  enforcement: string;
};

export type AccessibilityDocumentProps = {
  content: AccessibilityContent;
  labels?: Partial<AccessibilityLabels>;
  /** The locale the dates are written in, e.g. `en` or `de`. Default `en`. */
  locale?: string;
};

const STATUS_LABEL: Record<ConformanceStatus, 'statusFull' | 'statusPartial' | 'statusNone'> = {
  full: 'statusFull',
  partial: 'statusPartial',
  none: 'statusNone',
};

const ONE_PLACEHOLDER = /^\[\[[^[\]\r\n]+\]\]$/;
const INK = 'text-[var(--oc-ink,oklch(20.5%_0_none))]';
const INK_BODY = 'text-[var(--oc-ink-body,oklch(37.1%_0_none))]';
const INK_MUTED = 'text-[var(--oc-ink-muted,oklch(43.9%_0_none))]';
const H2 = 'm-0 text-2xl font-semibold tracking-tight font-[family-name:var(--oc-font-heading)]';
const LINK =
  'rounded-[var(--oc-radius,0.25rem)] text-[var(--oc-ink,oklch(20.5%_0_none))] underline underline-offset-2 hover:text-[var(--oc-ink-muted,oklch(43.9%_0_none))] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--oc-focus,oklch(20.5%_0_none))]';
const DL = 'm-0 mt-4 grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-[max-content_minmax(0,1fr)]';
const DT = `m-0 text-sm font-medium ${INK_MUTED} sm:pt-0.5`;
const DD = `m-0 min-w-0 ${INK_BODY}`;
const LIST = `m-0 mt-4 list-disc p-0 pl-6 ${INK_BODY}`;

/** Fills a label's `{name}` placeholders (a placeholder with no value stays as written). */
function fillLabel(label: string, values: Record<string, string>): string {
  return label.replace(/\{(\w+)\}/g, (match, name: string) => (name in values ? (values[name] ?? match) : match));
}

/** A text within a line: every `[[…]]` placeholder highlighted and announced, as `LegalText` does for paragraphs. */
function Inline({ text, placeholderLabel }: { text: string; placeholderLabel: string }) {
  return (
    <>
      {splitPlaceholders(text).map((part, i) =>
        'placeholder' in part ? (
          <span key={i}>
            <span className="sr-only">{`${placeholderLabel} `}</span>
            <mark data-placeholder className={`rounded-[var(--oc-radius,0.25rem)] bg-[var(--oc-line,oklch(92.2%_0_none))] px-1 ${INK}`}>
              {part.placeholder}
            </mark>
          </span>
        ) : (
          part.text
        ),
      )}
    </>
  );
}

/**
 * A `YYYY-MM-DD` date written in full for the locale (a `time`), or a placeholder still to be filled in (marked).
 * Anything else throws `RangeError`, so a mistyped date stops the build.
 */
function DateText({ value, locale, placeholderLabel }: { value: string; locale: string; placeholderLabel: string }) {
  if (ONE_PLACEHOLDER.test(value)) return <Inline text={value} placeholderLabel={placeholderLabel} />;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  const [year, month, day] = m ? [Number(m[1]), Number(m[2]), Number(m[3])] : [NaN, NaN, NaN];
  const date = new Date(Date.UTC(year, month - 1, day));
  if (!m || date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    throw new RangeError(`not a date (YYYY-MM-DD) or a [[placeholder]]: ${JSON.stringify(value)}`);
  }
  return <time dateTime={value}>{new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone: 'UTC' }).format(date)}</time>;
}

/** A contact as a link (`mailto:`, `tel:`), or marked while it is still a placeholder. */
function Contact({ value, href, placeholderLabel }: { value: string; href: string; placeholderLabel: string }) {
  if (splitPlaceholders(value).some((part) => 'placeholder' in part)) return <Inline text={value} placeholderLabel={placeholderLabel} />;
  return (
    <a href={href} className={LINK}>
      {value}
    </a>
  );
}

function Part({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="mt-12">
      <h2 id={id} className={H2}>
        {title}
      </h2>
      {children}
    </section>
  );
}

/**
 * An accessibility statement: the title, the date of the last update, then one titled region per part: the
 * conformance status (one sentence per status, from the labels), how the statement was prepared, the known limitations
 * (each naming its part), other ways to reach the service, feedback and contact with the response time, and the
 * enforcement procedure. `[[…]]` placeholders are highlighted and announced. Server component.
 */
export function AccessibilityDocument({ content, labels, locale = 'en' }: AccessibilityDocumentProps) {
  const id = useId();
  const l = { ...ACCESSIBILITY_LABELS, ...labels };
  const { title, updated, status, standard, assessment, limitations, alternatives, feedback, enforcement } = content;
  // a statement that contradicts itself, or leaves no way to report a barrier, stops the build
  if (status !== 'full' && limitations.length === 0) {
    throw new Error(`accessibility statement: status "${status}" needs at least one limitation (what does not yet conform)`);
  }
  if (!feedback.email?.trim() && !feedback.phone?.trim()) {
    throw new Error('accessibility statement: feedback needs an email or a phone, so a visitor can report a barrier');
  }
  const mark = l.placeholder;

  return (
    <div className={`box-border px-6 py-16 ${INK} wrap-break-word`}>
      <div className="mx-auto max-w-3xl">
        <h1 className="m-0 text-4xl font-semibold tracking-tight font-[family-name:var(--oc-font-heading)]">{title}</h1>
        <p className={`m-0 mt-3 text-sm ${INK_MUTED}`}>
          {l.updated} <DateText value={updated} locale={locale} placeholderLabel={mark} />
        </p>

        <Part id={`${id}-status`} title={l.status}>
          <div className="mt-4 text-lg">
            <LegalText text={fillLabel(l[STATUS_LABEL[status]], { standard })} placeholderLabel={mark} />
          </div>
        </Part>

        <Part id={`${id}-assessment`} title={l.assessment}>
          <dl className={DL}>
            <dt className={DT}>{l.assessedOn}</dt>
            <dd className={DD}>
              <DateText value={assessment.date} locale={locale} placeholderLabel={mark} />
            </dd>
            <dt className={DT}>{l.method}</dt>
            <dd className={DD}>
              <LegalText text={assessment.method} placeholderLabel={mark} />
            </dd>
          </dl>
        </Part>

        {limitations.length ? (
          <Part id={`${id}-limitations`} title={l.limitations}>
            <ul className={LIST}>
              {limitations.map((item, i) => (
                <li key={i} className="m-0 mt-2 p-0 pl-1">
                  <strong className={`font-semibold ${INK}`}>
                    <Inline text={item.part} placeholderLabel={mark} />
                  </strong>
                  {': '}
                  <Inline text={item.text} placeholderLabel={mark} />
                </li>
              ))}
            </ul>
          </Part>
        ) : null}

        {alternatives.length ? (
          <Part id={`${id}-alternatives`} title={l.alternatives}>
            <ul className={LIST}>
              {alternatives.map((item, i) => (
                <li key={i} className="m-0 mt-2 p-0 pl-1">
                  <Inline text={item} placeholderLabel={mark} />
                </li>
              ))}
            </ul>
          </Part>
        ) : null}

        <Part id={`${id}-feedback`} title={l.feedback}>
          <p className={`m-0 mt-4 ${INK_BODY}`}>{l.feedbackIntro}</p>
          <dl className={DL}>
            {feedback.email ? (
              <>
                <dt className={DT}>{l.email}</dt>
                <dd className={DD}>
                  <Contact value={feedback.email} href={`mailto:${feedback.email}`} placeholderLabel={mark} />
                </dd>
              </>
            ) : null}
            {feedback.phone ? (
              <>
                <dt className={DT}>{l.phone}</dt>
                <dd className={DD}>
                  <Contact value={feedback.phone} href={`tel:${feedback.phone.replace(/[^\d+]/g, '')}`} placeholderLabel={mark} />
                </dd>
              </>
            ) : null}
            <dt className={DT}>{l.response}</dt>
            <dd className={DD}>
              <Inline text={feedback.response} placeholderLabel={mark} />
            </dd>
          </dl>
        </Part>

        <Part id={`${id}-enforcement`} title={l.enforcement}>
          <div className="mt-4">
            <LegalText text={enforcement} placeholderLabel={mark} />
          </div>
        </Part>
      </div>
    </div>
  );
}

/** The accessibility statement in one locale: its content, labels and date format. */
export function AccessibilityPage({ locale }: { locale: 'en' | 'de' }) {
  return (
    <main id="main" tabIndex={-1} className="outline-none">
      <AccessibilityDocument
        content={CONTENT[locale]}
        labels={{ en: ACCESSIBILITY_LABELS, de: ACCESSIBILITY_LABELS_DE }[locale]}
        locale={locale}
      />
    </main>
  );
}
