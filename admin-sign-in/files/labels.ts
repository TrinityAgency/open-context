/** Every word the sign-in says. Pass `labels` (a part of it) to replace single ones; labels.de.ts is the German set. `{…}` is filled in. */
export const SIGN_IN_LABELS = {
  email: 'Email',
  passwordLabel: 'Password',
  showPassword: 'Show password',
  signIn: 'Sign in',
  signingIn: 'Signing in',
  asked: 'Sign in to open the page you asked for.',
  ended: 'Your session has ended. Sign in again to go on.',
  signedOut: 'You are signed out.',
  failed: 'The email or the password is not right.',
  throttled: 'Too many attempts. Try again in {minutes} minutes.',
  throttledOne: 'Too many attempts. Try again in one minute.',
  throttledSoon: 'Too many attempts. Wait a few minutes, then try again.',
  busy: 'Too many people are signing in at this moment. Try again in a few seconds; this attempt does not count.',
  notSetUp: 'Sign-in is not set up on this server, so the admin is closed.',
  setupTitle: 'The admin is closed until sign-in is set up',
  setupIntro: 'These settings are missing or wrong. Put them in .env.local, then restart the server.',
  codeTitle: 'Enter your code',
  codeLabel: 'Code',
  codeText: 'One more step for {email}.',
  codeContinue: 'Continue',
  codeChecking: 'Checking',
  codeWrong: 'That code is not right, or it has expired.',
};

export type SignInLabels = { [K in keyof typeof SIGN_IN_LABELS]: string };

/** The English set with `own` laid over it: a label left out, or undefined, stays as it is. */
export function signInLabels(own?: Partial<SignInLabels>): SignInLabels {
  const merged: SignInLabels = { ...SIGN_IN_LABELS };
  for (const key of Object.keys(SIGN_IN_LABELS) as (keyof SignInLabels)[]) {
    const value = own?.[key];
    if (typeof value === 'string') merged[key] = value;
  }
  return merged;
}
