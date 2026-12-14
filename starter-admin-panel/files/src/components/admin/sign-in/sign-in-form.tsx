'use client';

import { useActionState, useCallback, useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';

import type { SignInLabels } from './labels';
import { applyTheme } from './sign-in-look';
import { emailOf, fill, focusOf, noticeOf, type SetupItem, type SignInAction, type SignInState } from './sign-in-state';

type Props = { signIn: SignInAction; next?: string; initial: SignInState; labels: SignInLabels };

const subscribe = () => () => {};
/** False on the server and while the page hydrates, true once the scripts run: what only works with scripts waits for it. */
const useScripts = () => useSyncExternalStore(subscribe, () => true, () => false);

const BUTTON =
  'inline-flex h-8 w-full items-center justify-center rounded-adm bg-adm-brand px-3 text-[13px] leading-none font-medium whitespace-nowrap text-adm-on-brand select-none hover:bg-adm-brand-hover disabled:opacity-50 pointer-coarse:h-10';

/** The form: email and password sent to the action, the reason and the refusal above them. It works before the scripts have loaded. */
export function SignInForm({ signIn, next, initial, labels: L }: Props) {
  const [state, dispatch, pending] = useActionState(signIn, initial);
  // Each answer is a new object. The count makes its message a new element, so a screen reader says a second refusal too, when
  // the words are the same and the focus has not moved (Enter in the field it is in already).
  const [answer, setAnswer] = useState({ state, count: 0 });
  if (answer.state !== state) setAnswer({ state, count: answer.count + 1 });
  const id = useId();
  const scripts = useScripts();
  const [shown, setShown] = useState(false);
  const message = useRef<HTMLParagraphElement>(null);
  const password = useRef<HTMLInputElement>(null);
  const code = useRef<HTMLInputElement>(null);
  // A page that arrives without the inline script (after "Sign out" React runs none) takes the look on mount.
  const mount = useCallback((element: HTMLDivElement | null) => applyTheme(element), []);

  // After an answer, not at the first look: the field or the message that `focusOf` names.
  useEffect(() => {
    if (state === initial) return;
    const where = focusOf(state);
    (where === 'password' ? password : where === 'code' ? code : where === 'message' ? message : { current: null }).current?.focus();
  }, [state, initial]);

  if (state.status === 'not-set-up') return <div ref={mount}><SetupPanel help={state.help} labels={L} /></div>;

  const notice = noticeOf(state);
  const note = notice ? fill(L[notice.key], { minutes: notice.minutes ?? '' }) : null;
  const refusal = notice?.kind === 'refusal';
  const noteId = `${id}-note`;
  const hidden = next ? <input type="hidden" name="next" value={next} /> : null;
  const noteLine = note ? (
    refusal ? (
      <p key={`answer-${answer.count}`} ref={message} id={noteId} role="alert" tabIndex={-1} className="border border-adm-bad bg-adm-bad-tint px-3 py-2 text-adm-ink">{note}</p>
    ) : (
      <p role="status" className="border-s border-adm-line-strong ps-3 text-adm-body">{note}</p>
    )
  ) : null;

  if (state.status === 'code') {
    return (
      <div ref={mount}>
        <form action={dispatch} aria-label={L.codeTitle} className="grid gap-4">
          {hidden}
          <input type="hidden" name="email" value={state.email} />
          <div className="grid gap-1">
            <h2 className="font-adm-heading text-sm font-semibold text-adm-ink">{L.codeTitle}</h2>
            <p className="text-adm-body">{fill(L.codeText, { email: state.email })}</p>
          </div>
          {noteLine}
          <div className="grid gap-1.5">
            <label htmlFor={`${id}-code`} className="adm-label">{L.codeLabel}</label>
            <input ref={code} id={`${id}-code`} name="code" inputMode="numeric" autoComplete="one-time-code" required maxLength={12} aria-invalid={state.wrong || undefined} aria-describedby={refusal ? noteId : undefined} className="adm-field font-mono" />
          </div>
          <button type="submit" disabled={pending} aria-busy={pending || undefined} className={BUTTON}>{pending ? L.codeChecking : L.codeContinue}</button>
        </form>
      </div>
    );
  }

  return (
    <div ref={mount}>
      <form action={dispatch} onSubmit={() => setShown(false)} aria-label={L.signIn} className="grid gap-4">
        {hidden}
        {noteLine}
        <div className="grid gap-1.5">
          <label htmlFor={`${id}-email`} className="adm-label">{L.email}</label>
          <input id={`${id}-email`} name="email" type="email" autoComplete="username" required maxLength={254} defaultValue={emailOf(state)} className="adm-field" />
        </div>
        {/* The button stands beside the label and comes after the field: one Tab from the email reaches the password. */}
        <div className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1.5">
          <label htmlFor={`${id}-password`} className="adm-label">{L.passwordLabel}</label>
          <input ref={password} id={`${id}-password`} name="password" type={shown ? 'text' : 'password'} autoComplete="current-password" autoCapitalize="none" spellCheck={false} required maxLength={1024} aria-describedby={refusal ? noteId : undefined} className="adm-field col-span-2 row-start-2" />
          {scripts ? (
            <button type="button" aria-pressed={shown} onClick={() => setShown(!shown)} className="group relative col-start-2 row-start-1 -my-2 inline-flex items-center gap-1.5 py-2 text-xs leading-4 text-adm-body hover:text-adm-ink pointer-coarse:-my-3 pointer-coarse:py-3">
              <span aria-hidden="true" className="size-2.5 border border-adm-muted group-aria-pressed:border-adm-ink group-aria-pressed:bg-adm-ink" />
              {L.showPassword}
            </button>
          ) : null}
        </div>
        <button type="submit" disabled={pending} aria-busy={pending || undefined} className={`${BUTTON} mt-1`}>{pending ? L.signingIn : L.signIn}</button>
      </form>
    </div>
  );
}

/** Nothing to sign in to: no form. In development each setting and the command that makes it; elsewhere one sentence. */
function SetupPanel({ help, labels: L }: { help?: readonly SetupItem[]; labels: SignInLabels }) {
  if (!help || help.length === 0) return <p role="status" className="text-adm-body">{L.notSetUp}</p>;
  return (
    <div role="status" className="grid gap-4">
      <h2 className="font-adm-heading text-sm font-semibold text-adm-ink">{L.setupTitle}</h2>
      <p className="text-adm-body">{L.setupIntro}</p>
      <ul className="grid divide-y divide-adm-line border-y border-adm-line">
        {help.map((item) => (
          <li key={item.variable} className="grid gap-1.5 py-3">
            <code className="font-mono text-xs font-medium text-adm-ink">{item.variable}</code>
            <p className="text-adm-body">{item.detail}</p>
            <p className="text-xs text-adm-muted">{item.how}</p>
            <code tabIndex={0} className="block overflow-x-auto border border-adm-line bg-adm-sunk px-2 py-1.5 font-mono text-xs whitespace-nowrap text-adm-ink">{item.command}</code>
          </li>
        ))}
      </ul>
    </div>
  );
}
