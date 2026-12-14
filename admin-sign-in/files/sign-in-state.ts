/** One setting that is missing or wrong, for the set-up panel (development only): what, why, how to make it, the command. */
export type SetupItem = { variable: string; detail: string; how: string; command: string };

/**
 * What the page starts with (prop `state`) and what the action answers: one union.
 * `asked`: a deep link brought you here. `ended` and `signed-out` say why you are here. `code` is prepared, not supported:
 * the door draws it and has no logic for it. `not-set-up` draws no form; with `help` it lists each setting and its command.
 */
export type SignInState =
  | { status: 'idle' }
  | { status: 'asked' }
  | { status: 'failed'; email: string }
  | { status: 'throttled'; email: string; minutes?: number }
  | { status: 'busy'; email: string }
  | { status: 'ended' }
  | { status: 'signed-out' }
  | { status: 'code'; email: string; wrong?: boolean }
  | { status: 'not-set-up'; help?: readonly SetupItem[] };

export const IDLE: SignInState = { status: 'idle' };

/** The action the form is sent to: the previous state and the form in, the answer out. It redirects when the person is in. */
export type SignInAction = (previous: SignInState, form: FormData) => Promise<SignInState>;

/** What is said for a state, apart from its words: a reason is quiet (`status`), a refusal is an alert. */
export type Notice = { kind: 'reason' | 'refusal'; key: 'asked' | 'ended' | 'signedOut' | 'failed' | 'throttled' | 'throttledOne' | 'throttledSoon' | 'busy' | 'codeWrong'; minutes?: number };

/** The notice of a state, or null when it has none. Reasons are `role="status"` and take no focus; refusals are `role="alert"`. */
export function noticeOf(state: SignInState): Notice | null {
  switch (state.status) {
    case 'asked': return { kind: 'reason', key: 'asked' };
    case 'ended': return { kind: 'reason', key: 'ended' };
    case 'signed-out': return { kind: 'reason', key: 'signedOut' };
    case 'failed': return { kind: 'refusal', key: 'failed' };
    case 'busy': return { kind: 'refusal', key: 'busy' };
    case 'throttled': {
      if (state.minutes === undefined || !Number.isFinite(state.minutes)) return { kind: 'refusal', key: 'throttledSoon' };
      const minutes = Math.max(1, Math.ceil(state.minutes));
      return { kind: 'refusal', key: minutes === 1 ? 'throttledOne' : 'throttled', minutes };
    }
    case 'code': return state.wrong ? { kind: 'refusal', key: 'codeWrong' } : null;
    default: return null;
  }
}

/** The email a state keeps, for the field to show again (the password is never kept). */
export const emailOf = (state: SignInState): string => ('email' in state ? state.email : '');

/** Where focus goes after the action answered with this state: the password, the message, the code, or nowhere. */
export function focusOf(state: SignInState): 'password' | 'message' | 'code' | null {
  if (state.status === 'failed') return 'password';
  if (state.status === 'throttled' || state.status === 'busy') return 'message';
  if (state.status === 'code' && state.wrong) return 'code';
  return null;
}

/** Fills the `{name}` places of a label. A place with no value stays as it is. */
export const fill = (text: string, values: Readonly<Record<string, string | number>>): string =>
  text.replace(/\{(\w+)\}/g, (whole, name: string) => (name in values ? String(values[name]) : whole));
