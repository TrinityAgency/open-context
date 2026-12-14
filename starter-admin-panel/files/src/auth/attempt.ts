import type { AuthConfig, Person } from './config';
import { normalizeEmail } from './config';
import { TooBusy } from './password';
import type { SignInThrottle } from './throttle';

export type Attempt =
  | { status: 'signed-in'; person: Person }
  | { status: 'failed'; email: string }
  | { status: 'throttled'; email: string }
  | { status: 'busy'; email: string }
  | { status: 'not-set-up' };

type Verify = (password: string, hash: string | undefined) => Promise<boolean>;

/**
 * The sign-in's whole sequence, apart from the request and the cookie: reserve the attempt, then check the password, then
 * give the reservation back if the password was right or could not be checked. The reservation comes first because the check is slow; counting
 * afterwards would let every guess that arrives meanwhile through. A wrong email and a wrong password get the same answer
 * and cost the same work (`verify` checks against a dummy hash when there is no hash).
 */
export async function attemptSignIn(input: {
  config: AuthConfig;
  throttle: SignInThrottle;
  verify: Verify;
  email: string;
  password: string;
  address: string | null;
  now: number;
}): Promise<Attempt> {
  const { config, throttle, verify, password, address, now } = input;
  if (!config.ok) return { status: 'not-set-up' };
  const email = normalizeEmail(input.email).slice(0, 254);
  const reservation = throttle.reserve(email, address, now);
  if (!reservation) return { status: 'throttled', email };
  const person = config.users.get(email);
  let right: boolean;
  try {
    right = await verify(password, person?.hash);
  } catch (error) {
    reservation.release(); // nothing was checked, so nobody has guessed
    if (error instanceof TooBusy) return { status: 'busy', email };
    throw error;
  }
  if (!right || !person) return { status: 'failed', email };
  reservation.release();
  return { status: 'signed-in', person };
}
