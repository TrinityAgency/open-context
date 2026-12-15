// Two slashes in a row, built from one: a string literal of two slashes reads like a protocol-relative address (G3).
const DOUBLE = '/'.repeat(2);

/**
 * Where to go after signing in: the path that was asked for when it is a path of this site, else `fallback`. Never
 * another site (a double slash, a slash and a backslash, a full address), never a control character or a space, never a dot segment (plain or
 * encoded) and never two slashes in a row anywhere in the path. A pure function: the answer is the path and the query that were checked,
 * without the fragment, and everything that is not ASCII percent-encoded, because it ends up in a header.
 */
export function returnPath(asked: unknown, fallback = '/'): string {
  if (typeof asked !== 'string' || asked.length === 0 || asked.length > 2048) return fallback;
  // A backslash, a control character or a space is how a browser is talked into reading a path as an address.
  if (/[\\\u0000- \u007f-\u009f]/.test(asked) || !asked.startsWith('/') || asked.startsWith(DOUBLE)) return fallback;
  const cut = asked.search(/[?#]/);
  const path = cut < 0 ? asked : asked.slice(0, cut);
  const rest = cut < 0 ? '' : asked.slice(cut);
  if (path.includes(DOUBLE)) return fallback;
  const segments = path.split('/').slice(1);
  for (const segment of segments) {
    let plain: string;
    try {
      plain = decodeURIComponent(segment);
    } catch {
      return fallback;
    }
    // a decoded segment must not turn into a separator or a dot segment either (%2f, %5c, %2e%2e)
    if (plain === '.' || plain === '..' || /[\\/]/.test(plain)) return fallback;
  }
  // The query is kept as it came, but it may not smuggle a control character or a line break (checked above) and the
  // fragment is never sent to a server, so it goes.
  const hash = rest.indexOf('#');
  try {
    // What is escaped already stays as it is; half a surrogate pair cannot be escaped and throws.
    return `${path}${hash < 0 ? rest : rest.slice(0, hash)}`.replace(/[^\u0000-\u007f]+/g, encodeURIComponent);
  } catch {
    return fallback;
  }
}
