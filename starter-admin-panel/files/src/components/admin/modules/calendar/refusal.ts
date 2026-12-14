/**
 * Why a source will not put an appointment there:
 *   taken    the person has another one then, the time blocked around it included
 *   travel   there is too little time for the way from the visit before or to the next one
 *   cannot   the person does not do what was booked
 *   withdrawn  what was booked, or this length of it, is no longer offered
 *   again    two bookings met at the same moment; the same one may go through on the second try
 *   refused  any other rule of the database: nothing was written, and its log says which rule
 */
export type Refusal = 'taken' | 'travel' | 'cannot' | 'withdrawn' | 'again' | 'refused';

const ALL: readonly string[] = ['taken', 'travel', 'cannot', 'withdrawn', 'again', 'refused'] satisfies Refusal[];

/**
 * Thrown by a source that refuses an appointment before anything is written. The module turns it into a sentence at the
 * field; any other error is a fault, and the kit treats it as one. Known by its name, so it may come from any copy.
 */
export function bookingRefused(why: Refusal): Error {
  const error = new Error(`The appointment was refused: ${why}`);
  error.name = 'BookingRefused';
  return Object.assign(error, { why });
}

/** The reason in an error that a source threw, or null when it is no refusal. */
export function refusalOf(error: unknown): Refusal | null {
  if (!(error instanceof Error) || error.name !== 'BookingRefused') return null;
  const why = (error as Error & { why?: unknown }).why;
  return typeof why === 'string' && ALL.includes(why) ? (why as Refusal) : null;
}
