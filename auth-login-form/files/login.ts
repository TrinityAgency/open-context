import type { ReactNode } from 'react';
import type { LoginLabels } from './labels';

/**
 * What the page starts with and what the action answers. Nothing in it holds a password, and every state is plain data:
 * a submit without JavaScript comes back with it, through the visitor's browser (so an action never trusts it).
 */
export type LoginState =
  | { status: 'idle' }
  | { status: 'wrong'; email: string }
  | { status: 'throttled'; email: string; minutes?: number }
  | { status: 'busy'; email: string }
  | { status: 'unavailable'; email?: string }
  | { status: 'ended' }
  | { status: 'signed-out' }
  | { status: 'code'; email: string; wrong?: boolean };

/** Your server action: `useActionState` calls it with the previous state and the submitted form. */
export type LoginAction = (previous: LoginState, form: FormData) => Promise<LoginState>;

/** Another way to sign in: a link, or a form of its own that posts `provider` (the id) and `returnTo`. */
export type LoginProvider = {
  id: string;
  /** The provider's name; the button says `labels.continueWith` with it. */
  label: string;
  /** The provider's mark, drawn aria-hidden. No logo ships with the template. */
  icon?: ReactNode;
  href?: string;
  action?: string | ((form: FormData) => void | Promise<void>);
};

export type LoginMessage = {
  /** A refusal is announced at once (`alert`) and takes the focus; a notice is read in its turn (`status`). */
  kind: 'refusal' | 'notice';
  text: string;
};

function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (whole, key: string) => values[key] ?? whole);
}

/** The words for a state, or null when there is nothing to say. */
export function loginMessage(state: LoginState, labels: LoginLabels): LoginMessage | null {
  switch (state.status) {
    case 'wrong':
      return { kind: 'refusal', text: labels.wrong };
    case 'throttled': {
      const { minutes } = state;
      if (minutes === undefined || !Number.isFinite(minutes)) return { kind: 'refusal', text: labels.throttledSoon };
      const whole = Math.max(1, Math.ceil(minutes));
      return { kind: 'refusal', text: whole === 1 ? labels.throttledOne : fill(labels.throttled, { minutes: String(whole) }) };
    }
    case 'busy':
      return { kind: 'refusal', text: labels.busy };
    case 'unavailable':
      return { kind: 'refusal', text: labels.unavailable };
    case 'code':
      return state.wrong ? { kind: 'refusal', text: labels.codeWrong } : null;
    case 'ended':
      return { kind: 'notice', text: labels.ended };
    case 'signed-out':
      return { kind: 'notice', text: labels.signedOut };
    default:
      return null;
  }
}

/** The email a state carries (it stays in the field), or an empty text. */
export function keptEmail(state: LoginState): string {
  return 'email' in state && typeof state.email === 'string' ? state.email : '';
}

/** Where the focus goes when this state arrives: the password after `wrong`, the code after a wrong code, the message for the other refusals. */
export function focusTarget(state: LoginState): 'password' | 'code' | 'message' | null {
  switch (state.status) {
    case 'wrong':
      return 'password';
    case 'throttled':
    case 'busy':
    case 'unavailable':
      return 'message';
    case 'code':
      return state.wrong ? 'code' : null;
    default:
      return null;
  }
}

/** `Continue with {name}` for a provider. */
export function providerText(labels: LoginLabels, provider: Pick<LoginProvider, 'label'>): string {
  return fill(labels.continueWith, { name: provider.label });
}

/** The line under the code step's title, with the address in it. */
export function codeText(labels: LoginLabels, email: string): string {
  return fill(labels.codeText, { email });
}
