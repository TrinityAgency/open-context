import { headers } from 'next/headers';

/**
 * The address the sign-in throttle counts: the last X-Forwarded-For entry (the one the nearest proxy wrote), else
 * X-Real-IP, else null when the server cannot tell. Without a proxy that sets the header a client can forge it, which
 * escapes only the address count, never the email's. At most 64 characters.
 */
export async function requestAddress(): Promise<string | null> {
  const given = await headers();
  const forwarded = (given.get('x-forwarded-for') ?? '')
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean)
    .at(-1);
  const address = forwarded ?? given.get('x-real-ip')?.trim();
  return address ? address.slice(0, 64) : null;
}
