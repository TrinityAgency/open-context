// Derived from blog-post-page 2.1.0: types through @/.
import type { Post } from '@/utils/blog-content/site-types';

/**
 * The posts beside `slug` in `posts`, which is newest first, as `getPosts` gives it (so drafts and scheduled posts
 * are never neighbours): `newer` was published after it, `older` before it. The newest post has no `newer`, the
 * oldest no `older`, and a slug that is not in the list has neither. Each keeps its own type (e.g. its `lang`).
 */
export function postNeighbours<P extends Post>(posts: P[], slug: string): { newer?: P; older?: P } {
  const i = posts.findIndex((post) => post.slug === slug);
  if (i < 0) return {};
  const newer = posts[i - 1];
  const older = posts[i + 1];
  return { ...(newer ? { newer } : {}), ...(older ? { older } : {}) };
}
