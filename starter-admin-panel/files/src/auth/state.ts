import type { SetupHelp } from './setup';

/**
 * Every state this logic hands the sign-in page: what the page starts with (`startState`, start.ts) and what the sign-in
 * answers (`signInActions`, next/sign-in.ts). The door `admin-sign-in` draws each of them: its `SignInState` holds all of
 * these, and one more (`code`) that it draws with no logic behind it.
 */
export type AuthState =
  | { status: 'idle' }
  | { status: 'asked' }
  | { status: 'ended' }
  | { status: 'signed-out' }
  | { status: 'not-set-up'; help?: readonly SetupHelp[] }
  | { status: 'failed'; email: string }
  | { status: 'throttled'; email: string; minutes: number }
  | { status: 'busy'; email: string };
