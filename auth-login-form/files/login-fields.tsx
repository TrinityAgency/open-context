'use client';

import { useActionState, useEffect, useId, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from 'react';
import type { LoginLabels } from './labels';
import { codeText, focusTarget, keptEmail, loginMessage, type LoginAction, type LoginState } from './login';

export type LoginFieldsProps = {
  action: LoginAction;
  /** The state the page starts with (a submit without JavaScript comes back with the answer here). */
  initial: LoginState;
  labels: LoginLabels;
  /** `h1` (default) or `h2`, for a page that has an `h1` already. */
  headingLevel: 1 | 2;
  /** False in the `minimal` layout: the form is then named by `labels.title` and no heading is drawn. */
  showTitle: boolean;
  /** The path to go to after signing in; posted as `returnTo`. */
  returnTo?: string;
  /** The "Forgot password" link, rendered on the server and shown beside the password's label. */
  forgot?: ReactNode;
  /** What follows the form (the line with "or", the other ways to sign in, the sign-up line): the code step hides it. */
  children?: ReactNode;
};

// The colours, radius and fonts are the token contract's (design-tokens), each with its default. Fields and buttons are
// 2.75 rem high with 16 px text: a thumb hits them, and a phone does not zoom into the field.
const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--oc-focus,oklch(20.5%_0_none))]';
const INK = 'text-[var(--oc-ink,oklch(20.5%_0_none))]';
const BODY_FONT = 'font-[family-name:var(--oc-font-body)]';
const HEADING_FONT = 'font-[family-name:var(--oc-font-heading)]';
const RADIUS = 'rounded-[calc(var(--oc-radius,0.25rem)*1.5)]';
const LABEL = `m-0 block min-w-0 max-w-full wrap-break-word text-sm font-medium ${INK} ${BODY_FONT}`;
const FIELD = `m-0 box-border block h-11 w-full min-w-0 appearance-none ${RADIUS} border border-solid border-[var(--oc-line-strong,oklch(87%_0_none))] bg-[var(--oc-surface,#fff)] px-3 ${BODY_FONT} text-base ${INK} ${FOCUS}`;
const BUTTON = `m-0 box-border inline-flex min-h-11 w-full max-w-full appearance-none items-center justify-center ${RADIUS} border border-solid border-[var(--oc-brand,oklch(20.5%_0_none))] bg-[var(--oc-brand,oklch(20.5%_0_none))] px-4 py-2 text-center ${BODY_FONT} text-base font-medium wrap-break-word text-[var(--oc-on-brand,#fff)] hover:bg-[var(--oc-brand-hover,oklch(37.1%_0_none))] disabled:cursor-wait disabled:opacity-60 ${FOCUS}`;
const EYE = `m-0 box-border h-11 w-11 appearance-none items-center justify-center ${RADIUS} border-0 bg-transparent p-0 ${BODY_FONT} ${INK} ${FOCUS}`;
// A refusal or a notice: a panel on the sunk tint with an ink edge, so it is told by its words and its edge, not by a colour.
// The focus goes to it only from here, so that it is read; nobody can type into it or press it, so it draws no ring.
const PANEL = `m-0 box-border flex min-w-0 items-start gap-3 ${RADIUS} border border-solid border-[var(--oc-line-strong,oklch(87%_0_none))] border-l-4 border-l-[var(--oc-ink,oklch(20.5%_0_none))] bg-[var(--oc-surface-sunk,oklch(97%_0_none))] px-4 py-3 text-sm leading-relaxed wrap-break-word outline-none ${INK} ${BODY_FONT}`;
const TITLE = `m-0 text-2xl font-semibold leading-tight tracking-tight wrap-break-word ${HEADING_FONT} ${INK}`;
const LEAD = `m-0 text-base leading-relaxed wrap-break-word text-[var(--oc-ink-body,oklch(37.1%_0_none))] ${BODY_FONT}`;

const noop = () => () => {};

function Eye({ crossed }: { crossed: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="block">
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
      {crossed ? <path d="M4 4l16 16" /> : null}
    </svg>
  );
}

function Mark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="mt-px block shrink-0">
      <circle cx="12" cy="12" r="9.25" />
      <path d="M12 7.5v5.5M12 16.4v.1" />
    </svg>
  );
}

/**
 * The sign-in's fields and answers. Client island: `useActionState` runs your server action, so the form works before
 * hydration and without JavaScript (the page comes back with the answer). Every answer is drawn in words; where the focus
 * goes is the state's (`focusTarget`); "Show password" appears once the scripts run and hides the password again on submit.
 */
export function LoginFields({ action, initial, labels, headingLevel, showTitle, returnTo, forgot, children }: LoginFieldsProps) {
  const [state, formAction, pending] = useActionState(action, initial);
  // Each answer is a new object. The count makes its message a new element, so a screen reader says a second refusal too,
  // when the words are the same and the focus has not moved (Enter in the field it is in already).
  const [answer, setAnswer] = useState({ state, count: 0 });
  if (answer.state !== state) setAnswer({ state, count: answer.count + 1 });
  const id = useId();
  const [shown, setShown] = useState(false);
  // The eye button is drawn once the scripts run (a dead button is worse than none); the column is reserved either way.
  const ready = useSyncExternalStore(noop, () => true, () => false);
  const sending = useRef(false);
  const passwordRef = useRef<HTMLInputElement>(null);
  const codeRef = useRef<HTMLInputElement>(null);
  const messageRef = useRef<HTMLDivElement>(null);

  // Each answer is a new object, so a second refusal in a row moves the focus again.
  useEffect(() => {
    sending.current = false;
    const target = focusTarget(state);
    if (target === 'password') passwordRef.current?.focus();
    else if (target === 'code') codeRef.current?.focus();
    else if (target === 'message') messageRef.current?.focus();
  }, [state]);
  useEffect(() => {
    if (!pending) sending.current = false;
  }, [pending]);

  const code = state.status === 'code';
  const message = loginMessage(state, labels);
  const refusal = message?.kind === 'refusal';
  const messageId = `${id}-message`;
  const titleId = `${id}-title`;
  const Heading = headingLevel === 1 ? 'h1' : 'h2';
  const heading = showTitle ? (
    <Heading id={titleId} className={TITLE}>
      {code ? labels.codeTitle : labels.title}
    </Heading>
  ) : null;

  // A second press while the first is on its way sends nothing; the password is hidden again whatever it was.
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    if (sending.current) {
      event.preventDefault();
      return;
    }
    sending.current = true;
    setShown(false);
  };

  const email = keptEmail(state);
  const formName = showTitle ? { 'aria-labelledby': titleId } : { 'aria-label': code ? labels.codeTitle : labels.title };

  return (
    <div data-login-body="" className="grid min-w-0 grid-cols-1 gap-6">
      {heading}
      {code ? <p className={showTitle ? `${LEAD} -mt-3` : LEAD}>{codeText(labels, state.email)}</p> : null}
      {message ? (
        <div
          key={`answer-${answer.count}`}
          ref={messageRef}
          id={messageId}
          role={refusal ? 'alert' : 'status'}
          tabIndex={refusal ? -1 : undefined}
          data-message={state.status}
          className={PANEL}
        >
          {refusal ? <Mark /> : null}
          <p className="m-0 min-w-0">{message.text}</p>
        </div>
      ) : null}

      {code ? (
        <form key="code" action={formAction} onSubmit={onSubmit} data-login="" data-status={state.status} {...formName} className="m-0 grid min-w-0 grid-cols-1 gap-5">
          <input type="hidden" name="email" value={state.email} />
          {returnTo ? <input type="hidden" name="returnTo" value={returnTo} /> : null}
          <div className="grid min-w-0 gap-2">
            <label htmlFor={`${id}-code`} className={LABEL}>
              {labels.codeLabel}
            </label>
            <input
              ref={codeRef}
              id={`${id}-code`}
              type="text"
              name="code"
              required
              autoFocus
              maxLength={32}
              inputMode="numeric"
              autoComplete="one-time-code"
              spellCheck={false}
              aria-invalid={state.wrong ? true : undefined}
              aria-describedby={state.wrong ? messageId : undefined}
              className={FIELD}
            />
          </div>
          <button type="submit" disabled={pending} className={BUTTON}>
            {pending ? labels.codeChecking : labels.codeContinue}
          </button>
        </form>
      ) : (
        <form key="password" action={formAction} onSubmit={onSubmit} data-login="" data-status={state.status} {...formName} className="m-0 grid min-w-0 grid-cols-1 gap-5">
          {returnTo ? <input type="hidden" name="returnTo" value={returnTo} /> : null}
          <div className="grid min-w-0 gap-2">
            <label htmlFor={`${id}-email`} className={LABEL}>
              {labels.email}
            </label>
            <input
              id={`${id}-email`}
              type="email"
              name="email"
              required
              maxLength={254}
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              defaultValue={email}
              className={FIELD}
            />
          </div>
          <div className="grid min-w-0 gap-2">
            <div className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <label htmlFor={`${id}-password`} className={LABEL}>
                {labels.passwordLabel}
              </label>
              {forgot}
            </div>
            <div className="relative min-w-0">
              <input
                ref={passwordRef}
                id={`${id}-password`}
                type={shown ? 'text' : 'password'}
                name="password"
                required
                autoFocus={state.status === 'wrong'}
                autoComplete="current-password"
                autoCapitalize="none"
                spellCheck={false}
                aria-describedby={state.status === 'wrong' ? messageId : undefined}
                className={`${FIELD} pr-12`}
              />
              <button
                type="button"
                aria-label={labels.showPassword}
                aria-pressed={shown}
                aria-controls={`${id}-password`}
                onClick={() => setShown((now) => !now)}
                className={`${EYE} absolute right-0 top-0 ${ready ? 'inline-flex' : 'hidden'}`}
              >
                <Eye crossed={shown} />
              </button>
            </div>
          </div>
          <button type="submit" disabled={pending} className={BUTTON}>
            {pending ? labels.signingIn : labels.signIn}
          </button>
        </form>
      )}

      {code ? null : children}
    </div>
  );
}
