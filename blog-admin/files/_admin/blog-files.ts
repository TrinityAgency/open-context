// The blog's files read through the store (the folder store or the GitHub store alike): the posts as the list shows
// them, one post for its form, the authors and categories, and which posts name an author or a category.
import { BlogContentError, authorsFile, categoriesFile, instantOf, parseWith, parseYaml, splitFrontMatter } from '../_parts/blog-content/front-matter';
import type { Author, Category } from '../_parts/blog-content/site-types';
import { ADMIN } from '../content';
import type { Live } from './action-state';
import type { PersonKind } from './form-values';
import { postPath, readPostFile, type KnownIds, type PostInput } from './post-file';
import type { ContentStore } from './store';

export const POSTS_DIR = `${ADMIN.blogDir}/posts`;
export type PeopleFile = 'authors' | 'categories';
export const peoplePath = (file: PeopleFile) => `${ADMIN.blogDir}/${file}.yaml`;
export const peopleFileOf = (kind: PersonKind): PeopleFile => (kind === 'author' ? 'authors' : 'categories');

export type PostState = 'published' | 'scheduled' | 'draft';
export type PostRow = { slug: string; title: string; state: PostState; publishedAt: string; category: string; authorIds: string[] };

/** A post's state at `now`: a draft, scheduled (dated after now), or published. */
export function stateOf(post: { draft: boolean; publishedAt: string }, now: number): PostState {
  if (post.draft) return 'draft';
  return instantOf(post.publishedAt) > now ? 'scheduled' : 'published';
}

/** When a saved post goes live. */
export function liveOf(post: { draft: boolean; publishedAt: string }, now: number): Live {
  const state = stateOf(post, now);
  return state === 'draft' ? 'draft' : state === 'scheduled' ? 'scheduled' : 'next-build';
}

const slugOf = (name: string) => name.replace(/\.mdx$/, '');

/** Every post file, newest first (by publishedAt, then slug); files the blog would refuse are listed apart. */
export async function loadPosts(store: ContentStore, now: number): Promise<{ rows: PostRow[]; broken: string[] }> {
  const names = (await store.list(POSTS_DIR)).filter((name) => name.endsWith('.mdx'));
  const rows: { at: number; row: PostRow }[] = [];
  const broken: string[] = [];
  for (const name of names) {
    const path = `${POSTS_DIR}/${name}`;
    const file = await store.read(path);
    if (!file) continue;
    try {
      const post = readPostFile(file.text, path);
      const row = { slug: post.slug, title: post.title, state: stateOf(post, now), publishedAt: post.publishedAt, category: post.category, authorIds: post.authorIds };
      rows.push({ at: instantOf(post.publishedAt), row });
    } catch (error) {
      if (!(error instanceof BlogContentError)) throw error;
      broken.push(slugOf(name));
    }
  }
  rows.sort((a, b) => b.at - a.at || a.row.slug.localeCompare(b.row.slug));
  return { rows: rows.map((entry) => entry.row), broken };
}

export type LoadedPost =
  | { status: 'ok'; input: PostInput; version: string }
  | { status: 'missing' }
  | { status: 'broken'; message: string; version: string };

/** One post for its form, with the version it was read at. */
export async function loadPost(store: ContentStore, slug: string): Promise<LoadedPost> {
  const path = postPath(slug);
  const file = await store.read(path);
  if (!file) return { status: 'missing' };
  try {
    return { status: 'ok', input: readPostFile(file.text, path), version: file.version };
  } catch (error) {
    if (!(error instanceof BlogContentError)) throw error;
    return { status: 'broken', message: error.message, version: file.version };
  }
}

export type People<F extends PeopleFile> = { rows: F extends 'authors' ? Author[] : Category[]; version: string | null };

/** authors.yaml or categories.yaml, with its version (null while the file does not exist); throws the blog's error for a file it would refuse. */
export async function loadPeople<F extends PeopleFile>(store: ContentStore, file: F): Promise<People<F>> {
  const path = peoplePath(file);
  const stored = await store.read(path);
  if (!stored) return { rows: [], version: null } as People<F>;
  const schema = file === 'authors' ? authorsFile : categoriesFile;
  const rows = parseWith(schema, parseYaml(stored.text, path, file), path, file);
  return { rows, version: stored.version } as People<F>;
}

/** The author and category ids a post may name. */
export async function knownIds(store: ContentStore): Promise<KnownIds> {
  const [authors, categories] = await Promise.all([loadPeople(store, 'authors'), loadPeople(store, 'categories')]);
  return { authorIds: authors.rows.map((a) => a.id), categoryIds: categories.rows.map((c) => c.id) };
}

/**
 * The posts (drafts and scheduled ones too) that name an author or a category, sorted. A post whose front matter
 * cannot be read counts as naming it: removing the id could still stop the blog's build.
 */
export async function postsNaming(store: ContentStore, kind: PersonKind, id: string): Promise<string[]> {
  const names = (await store.list(POSTS_DIR)).filter((name) => name.endsWith('.mdx'));
  const naming: string[] = [];
  for (const name of names) {
    const path = `${POSTS_DIR}/${name}`;
    const file = await store.read(path);
    if (!file) continue;
    let data: unknown;
    try {
      data = splitFrontMatter(file.text, path).data;
    } catch {
      naming.push(slugOf(name));
      continue;
    }
    const front = (data && typeof data === 'object' ? data : {}) as { authorIds?: unknown; category?: unknown };
    const named = kind === 'author' ? (Array.isArray(front.authorIds) ? front.authorIds : []) : [front.category];
    if (named.includes(id)) naming.push(slugOf(name));
  }
  return naming.sort();
}
