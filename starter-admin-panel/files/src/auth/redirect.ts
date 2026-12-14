import { ADMIN_PATH } from './paths';

/**
 * Where to go after signing in: the page that was asked for, when it is a path of this admin, else the admin's front
 * page. Never another site (a double slash, a full address, a slash and a backslash), never a path outside the admin, never `..` out of it.
 * The answer is the parsed path and query, not the text that came in.
 */
export function safeNext(asked: unknown): string {
  if (typeof asked !== 'string' || asked.length === 0 || asked.length > 2048) return ADMIN_PATH;
  // A backslash, a control character or a space is how a browser is talked into reading a path as an address.
  if (/[\\\u0000- \u007f]/.test(asked) || !asked.startsWith('/')) return ADMIN_PATH;
  let url: URL;
  try {
    url = new URL(asked, 'http://admin.invalid');
  } catch {
    return ADMIN_PATH;
  }
  if (url.origin !== 'http://admin.invalid') return ADMIN_PATH;
  const inside = url.pathname === ADMIN_PATH || url.pathname.startsWith(`${ADMIN_PATH}/`);
  return inside ? `${url.pathname}${url.search}` : ADMIN_PATH;
}

/** Why somebody is on the sign-in page, when it is not that they asked for a page: the only two words the address may carry. */
export type Reason = 'ended' | 'signed-out';

/** The reason an address carries: one of the two words, exactly, else null. */
export function reasonOf(value: unknown): Reason | null {
  return value === 'ended' || value === 'signed-out' ? value : null;
}

/** The sign-in address for a page that was asked for while nobody was signed in; `next` first, then the reason when there is one. */
export function signInFor(path: string, signIn: string, reason?: Reason): string {
  return `${signIn}?next=${encodeURIComponent(path)}${reason ? `&reason=${reason}` : ''}`;
}

/** The address of an admin page as it was asked for: its path segments and its query. */
export function askedPath(segments: readonly string[], query: Readonly<Record<string, string | string[] | undefined>>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) for (const one of typeof value === 'string' ? [value] : (value ?? [])) search.append(key, one);
  const text = search.toString();
  return `${[ADMIN_PATH, ...segments.map(encodeURIComponent)].join('/')}${text ? `?${text}` : ''}`;
}
