'use client';

import { useActionState, useId } from 'react';
import { IDLE, type SignInState } from '../_admin/action-state';
import type { AdminLabels } from '../labels';
import { Notice } from './notice';
import { FIELD, LABEL, PRIMARY } from './styles';

export type SignInAction = (previous: SignInState, form: FormData) => Promise<SignInState>;

/**
 * The sign-in form: email and password, sent to the sign-in action. Client island; it works before hydration and
 * without JavaScript. A refusal says the same for a wrong password, an unknown email and too many attempts.
 */
export function SignInForm({ signIn, labels, initial = IDLE }: { signIn: SignInAction; labels: AdminLabels; initial?: SignInState }) {
  const [state, formAction, pending] = useActionState(signIn, initial);
  const id = useId();
  const failed = state.status === 'failed';
  return (
    <form action={formAction} className="m-0">
      <Notice>
        {failed ? <p id={`${id}-failed`} className="m-0">{labels.signInFailed}</p> : null}
        {state.status === 'not-configured' ? <p className="m-0">{labels.notConfigured}</p> : null}
      </Notice>
      <div className="m-0 mt-5 grid grid-cols-1 gap-5">
        <div className="m-0">
          <label htmlFor={`${id}-email`} className={LABEL}>
            {labels.email}
          </label>
          <input
            id={`${id}-email`}
            name="email"
            type="email"
            autoComplete="username"
            required
            maxLength={254}
            defaultValue={failed ? state.email : ''}
            aria-describedby={failed ? `${id}-failed` : undefined}
            className={FIELD}
          />
        </div>
        <div className="m-0">
          <label htmlFor={`${id}-password`} className={LABEL}>
            {labels.password}
          </label>
          <input
            id={`${id}-password`}
            name="password"
            type="password"
            autoComplete="current-password"
            required
            maxLength={1024}
            aria-describedby={failed ? `${id}-failed` : undefined}
            className={FIELD}
          />
        </div>
        <div className="m-0">
          <button type="submit" disabled={pending} className={PRIMARY}>
            {pending ? labels.signingIn : labels.signIn}
          </button>
        </div>
      </div>
    </form>
  );
}
