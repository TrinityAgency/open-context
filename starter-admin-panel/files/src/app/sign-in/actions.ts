'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getConfig } from '@/auth/env';
import { attemptSignIn } from '@/auth/attempt';
import { secureCookies } from '@/auth/config';
import { SIGNED_OUT_ADDRESS } from '@/auth/paths';
import { verifyPassword } from '@/auth/password';
import { safeNext } from '@/auth/redirect';
import { requestAddress } from '@/auth/request';
import { COOKIE, cookieOptions, sessionCookie } from '@/auth/session';
import { createSignInThrottle, THROTTLE_WINDOW_MINUTES, type SignInThrottle } from '@/auth/throttle';
import type { SignInState } from '@/components/admin/sign-in/sign-in-state';

// One throttle per server process; the global keeps it across development reloads.
const shared = globalThis as typeof globalThis & { __adminSignInThrottle?: SignInThrottle };
const throttle = (shared.__adminSignInThrottle ??= createSignInThrottle());

const text = (value: FormDataEntryValue | null): string => (typeof value === 'string' ? value : '');

/** Reads the form and the request, runs the sequence in src/auth/attempt.ts, and sets the cookie when it signed in. */
export async function signIn(_previous: SignInState, form: FormData): Promise<SignInState> {
  const attempt = await attemptSignIn({
    config: getConfig(),
    throttle,
    verify: verifyPassword,
    email: text(form.get('email')),
    password: text(form.get('password')),
    address: await requestAddress(),
    now: Date.now(),
  });
  // The window is the longest the wait can be: a refused attempt is not counted, so it may be shorter.
  if (attempt.status === 'throttled') return { ...attempt, minutes: THROTTLE_WINDOW_MINUTES };
  if (attempt.status !== 'signed-in') return attempt;
  const config = getConfig();
  if (!config.ok) return { status: 'not-set-up' };
  (await cookies()).set(COOKIE.name, sessionCookie(attempt.person, config.secret, Date.now()), cookieOptions(secureCookies()));
  redirect(safeNext(text(form.get('next'))));
}

/** Ends the session in this browser and goes to the sign-in page, which says that you are signed out. */
export async function signOut(): Promise<void> {
  (await cookies()).set(COOKIE.name, '', { ...cookieOptions(secureCookies()), maxAge: 0 });
  redirect(SIGNED_OUT_ADDRESS);
}
