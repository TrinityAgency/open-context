'use client';

import { useActionState } from 'react';
import { IDLE, type DeleteState } from '../_admin/action-state';
import type { AdminLabels } from '../labels';
import { errorText } from './fill';
import { Notice } from './notice';
import { LINK, PRIMARY } from './styles';

export type DeleteAction = (previous: DeleteState, form: FormData) => Promise<DeleteState>;

/** The delete confirmation's button: delete the post at the version this page showed. Client island. */
export function DeleteForm({
  slug,
  version,
  signInHref,
  remove,
  labels: l,
  initial = IDLE,
}: {
  slug: string;
  version: string;
  signInHref: string;
  remove: DeleteAction;
  labels: AdminLabels;
  initial?: DeleteState;
}) {
  const [state, formAction, pending] = useActionState(remove, initial);
  return (
    <form action={formAction} className="m-0">
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="version" value={version} />
      <Notice className="m-0 mb-4 empty:mb-0">
        {state.status === 'conflict' ? <p className="m-0">{l.deleteConflict}</p> : null}
        {state.status === 'failed' ? <p className="m-0">{l.storeFailed}</p> : null}
        {state.status === 'invalid' ? state.errors.map((error, i) => <p key={i} className="m-0">{errorText(error, l)}</p>) : null}
        {state.status === 'signed-out' ? (
          <p className="m-0">
            {l.signedOut}{' '}
            <a href={signInHref} target="_blank" rel="noopener" className={LINK}>
              {l.signInAgain}
            </a>
          </p>
        ) : null}
      </Notice>
      <button type="submit" disabled={pending} className={PRIMARY}>
        {l.deleteConfirm}
      </button>
    </form>
  );
}
