import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { attemptSignIn } from '../attempt';
import { secureCookies, type AuthConfig } from '../config';
import { SIGNED_OUT_ADDRESS } from '../paths';
import { verifyPassword } from '../password';
import { reasonOf, safeNext } from '../redirect';
import { COOKIE, cookieOptions, sessionCookie } from '../session';
import { setupHelp } from '../setup';
import { startState } from '../start';
import type { AuthState } from '../state';
import { createSignInThrottle, THROTTLE_WINDOW_MINUTES, type SignInThrottle } from '../throttle';
import { requestAddress } from './request';

/** The settings of this server: `readConfig(process.env, <the ids of your roles>)`, read again when the variables change. */
export type GetConfig = () => AuthConfig;

type Query = Readonly<Record<string, string | string[] | undefined>>;
const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

/**
 * What the sign-in page starts with: where to go after signing in (`next`, always a path of the admin) and the state to
 * draw. Read for each request, never at build time. What is missing from the settings is listed in development only: a
 * stranger learns from that list how the server is set up.
 */
export async function signInPage(getConfig: GetConfig, searchParams: Promise<Query>): Promise<{ next: string; state: AuthState }> {
  await connection();
  const query = await searchParams;
  const next = safeNext(first(query.next));
  const config = getConfig();
  const help = setupHelp(config, process.env.NODE_ENV !== 'production');
  return { next, state: startState({ config, next, reason: reasonOf(first(query.reason)), help }) };
}

// One throttle per server process; the global keeps it across development reloads.
const shared = globalThis as typeof globalThis & { __adminSignInThrottle?: SignInThrottle };

const text = (value: FormDataEntryValue | null): string => (typeof value === 'string' ? value : '');

/**
 * The sign-in's two server functions. Call them from a file of yours that starts with 'use server': anyone on the internet
 * can call those, with anything. `signIn` reads the form and the request, runs the sequence in attempt.ts, sets the session
 * cookie and goes to the page that was asked for; otherwise it answers why not. `signOut` ends the session in this browser
 * and goes to the sign-in page, which says that you are signed out.
 */
export function signInActions(getConfig: GetConfig) {
  const throttle = (shared.__adminSignInThrottle ??= createSignInThrottle());
  return {
    async signIn(_previous: unknown, form: FormData): Promise<AuthState> {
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
    },
    async signOut(): Promise<void> {
      (await cookies()).set(COOKIE.name, '', { ...cookieOptions(secureCookies()), maxAge: 0 });
      redirect(SIGNED_OUT_ADDRESS);
    },
  };
}
