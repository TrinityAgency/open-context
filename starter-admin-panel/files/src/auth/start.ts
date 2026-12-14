import type { SignInState } from '@/components/admin/sign-in/sign-in-state';
import type { AuthConfig } from './config';
import { ADMIN_PATH } from './paths';
import type { Reason } from './redirect';
import type { SetupHelp } from './setup';

/**
 * What the sign-in page starts with. Nothing set up: closed (and, in development, the list of settings). Otherwise a reason in the
 * address (the session ended, or you signed out), else "asked" when the page that was asked for is not the front page, else idle.
 */
export function startState(input: { config: AuthConfig; next: string; reason: Reason | null; help: readonly SetupHelp[] }): SignInState {
  const { config, next, reason, help } = input;
  if (!config.ok) return help.length === 0 ? { status: 'not-set-up' } : { status: 'not-set-up', help };
  if (reason) return { status: reason };
  return next === ADMIN_PATH ? { status: 'idle' } : { status: 'asked' };
}
