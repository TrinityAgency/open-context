'use server';

import { getConfig } from '@/access/env';
import { signInActions } from '@/auth/next/sign-in';
import type { SignInState } from '@/components/admin/sign-in/sign-in-state';

// The sequence, the cookie and the throttle are admin-auth's (src/auth); this file gives them the settings of this server.
const door = signInActions(getConfig);

/** Checks the password, sets the session cookie and goes to the page that was asked for; otherwise answers why not. */
export async function signIn(previous: SignInState, form: FormData): Promise<SignInState> {
  return door.signIn(previous, form);
}

/** Ends the session in this browser and goes to the sign-in page, which says that you are signed out. */
export async function signOut(): Promise<void> {
  return door.signOut();
}
