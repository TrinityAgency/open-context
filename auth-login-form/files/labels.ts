export type LoginLabels = {
  /** The heading, and the name of the form in the `minimal` layout. */
  title: string;
  email: string;
  /** The password field's label (named so that a secret scanner does not read the English default as a password). */
  passwordLabel: string;
  /** The name of the eye button; it stays the same whether the password is shown or not (the button says which with `aria-pressed`). */
  showPassword: string;
  signIn: string;
  /** The button while the form is being sent. */
  signingIn: string;
  /** An unknown email and a wrong password say the same thing. */
  wrong: string;
  /** `{minutes}` is the number of minutes to wait. */
  throttled: string;
  throttledOne: string;
  /** When the action does not say how long. */
  throttledSoon: string;
  busy: string;
  unavailable: string;
  ended: string;
  signedOut: string;
  /** The word on the line between the form and the other ways to sign in. */
  or: string;
  /** `{name}` is the provider's label. */
  continueWith: string;
  codeTitle: string;
  codeLabel: string;
  /** `{email}` is the address the code was sent for. */
  codeText: string;
  codeContinue: string;
  codeChecking: string;
  codeWrong: string;
};

export const LOGIN_LABELS: LoginLabels = {
  title: 'Sign in',
  email: 'Email',
  passwordLabel: 'Password',
  showPassword: 'Show password',
  signIn: 'Sign in',
  signingIn: 'Signing in',
  wrong: 'The email or the password is not right.',
  throttled: 'Too many attempts. Try again in {minutes} minutes.',
  throttledOne: 'Too many attempts. Try again in one minute.',
  throttledSoon: 'Too many attempts. Wait a few minutes, then try again.',
  busy: 'Too many people are signing in at this moment. Try again in a few seconds. This attempt does not count.',
  unavailable: 'Sign-in is not available right now. Your password was not checked. Try again in a few minutes.',
  ended: 'Your session has ended. Sign in again to go on.',
  signedOut: 'You are signed out.',
  or: 'or',
  continueWith: 'Continue with {name}',
  codeTitle: 'Enter your code',
  codeLabel: 'Code',
  codeText: 'One more step for {email}.',
  codeContinue: 'Continue',
  codeChecking: 'Checking',
  codeWrong: 'That code is not right, or it has expired.',
};
