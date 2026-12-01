// A path from input, resolved inside one of the blog's folders or refused. Every store calls it before it touches a
// file: names come from validated ids and sanitised file names, and this is the check behind them.
import { isAbsolute, resolve, sep } from 'node:path';
import { ADMIN } from '../content';

/**
 * The absolute path of `rel` (relative to the project root `root`, with `/`), when it lies in one of `allowed` (the
 * blog's content and image folders by default). Throws `blog-admin: <rel> is outside the blog's folders` for an empty
 * or absolute path, one holding `..`, a backslash or a NUL, and one that resolves anywhere else.
 */
export function inside(root: string, rel: string, allowed: string[] = [ADMIN.blogDir, ADMIN.imageDir]): string {
  const outside = new Error(`blog-admin: ${rel} is outside the blog's folders`);
  if (typeof rel !== 'string' || rel === '' || isAbsolute(rel) || /\.\.|\\|\0/.test(rel)) throw outside;
  const at = resolve(root, rel);
  for (const folder of allowed) {
    const base = resolve(root, folder);
    if (at === base || at.startsWith(base + sep)) return at;
  }
  throw outside;
}
