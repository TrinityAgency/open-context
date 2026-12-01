'use client';

import { useActionState } from 'react';
import { IDLE, type Idle, type SignedOut } from '../_admin/action-state';
import type { AdminLabels } from '../labels';
import { LINK, SMALL_BUTTON } from './styles';

export type SignOutAction = () => Promise<SignedOut>;

/** The header's sign-out button. Client island: a session that already ended shows a link to the sign-in page. */
export function SignOutButton({ signOut, signInHref, labels }: { signOut: SignOutAction; signInHref: string; labels: AdminLabels }) {
  const [state, formAction, pending] = useActionState<Idle | SignedOut>(signOut, IDLE);
  if (state.status === 'signed-out') {
    return (
      <a href={signInHref} className={`${LINK} text-sm`}>
        {labels.signIn}
      </a>
    );
  }
  return (
    <form action={formAction} className="m-0">
      <button type="submit" disabled={pending} className={SMALL_BUTTON}>
        {labels.signOut}
      </button>
    </form>
  );
}
