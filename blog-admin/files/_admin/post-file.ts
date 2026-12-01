// The blog's own files, built from the dashboard's forms and read back into them. Every file goes through the blog's
// own schema and MDX compiler (the blog-content part) before it is built, and is read back once built: nothing is
// built that createBlog would refuse or read differently.
import { stringify } from 'yaml';
import { RESERVED_SLUGS } from '../_parts/blog-content/blog-paths';
import {
  BlogContentError,
  ID,
  authorsFile,
  categoriesFile,
  parseWith,
  parseYaml,
  postFrontMatter,
  splitFrontMatter,
} from '../_parts/blog-content/front-matter';
import { compileMdx } from '../_parts/blog-content/mdx';
import { ADMIN } from '../content';
import { BodyRefusal, remarkBodyRules, type BodyCode } from './body-rules';
import type { ImageRef, PostSource } from '../site-types';

export type PostInput = {
  slug: string;
  title: string;
  description: string;
  publishedAt: string;
  updatedAt?: string;
  authorIds: string[];
  category: string;
  tags: string[];
  image?: ImageRef;
  draft: boolean;
  lang?: string;
  source?: PostSource;
  body: string;
};

/**
 * A refusal for one form field; `line` is the body's own line (1 = its first) for a body refusal, and `code` names one
 * of the dashboard's own body rules (body-rules.ts).
 */
export type FieldError = { field: string; message: string; line?: number; code?: BodyCode };

/** The blog's author and category ids: a post naming another one would stop the whole blog. */
export type KnownIds = { authorIds: readonly string[]; categoryIds: readonly string[] };

const SLUG_MAX = 200;
// lineWidth 0: never fold a long line (a folded scalar is one more way to read a value back differently).
const YAML_OPTIONS = { lineWidth: 0 } as const;
const KEYS = ['title', 'description', 'publishedAt', 'updatedAt', 'authorIds', 'category', 'tags', 'image', 'draft', 'lang', 'source'] as const;

/** Why a slug cannot name a post, or null: an id (ID), at most 200 characters, not one of the blog's own routes. */
export function slugError(slug: string): string | null {
  if (typeof slug !== 'string' || !ID.test(slug)) return 'must be lowercase letters and digits, joined by single hyphens';
  if (slug.length > SLUG_MAX) return `is at most ${SLUG_MAX} characters`;
  if ((RESERVED_SLUGS as readonly string[]).includes(slug)) return `is reserved for the blog's own routes (${RESERVED_SLUGS.join(', ')})`;
  return null;
}

/** The body as a post file holds it: LF line endings, ending with one line break. */
export function fileBody(body: string): string {
  const text = body.replace(/\r\n?/g, '\n');
  return text.endsWith('\n') ? text : `${text}\n`;
}

// A key the input leaves out stays out of the file.
function ordered<T extends Record<string, unknown>>(value: T, keys: readonly string[]): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const key of keys) if (value[key] !== undefined) out[key] = value[key];
  return out;
}

// The text of a refusal without the `<file>[:<line>]: ` its message starts with.
function what(error: BlogContentError): string {
  const prefix = `${error.file}${error.line === undefined ? '' : `:${error.line}`}: `;
  return error.message.startsWith(prefix) ? error.message.slice(prefix.length) : error.message;
}

function issueErrors(issues: { path: (string | number)[]; message: string }[], fieldOf: (path: (string | number)[]) => string): FieldError[] {
  return issues.map((issue) => {
    const field = fieldOf(issue.path);
    const rest = issue.path.slice(field.split('.').length).join('.');
    return { field, message: rest ? `${rest}: ${issue.message}` : issue.message };
  });
}

export function postPath(slug: string): string {
  return `${ADMIN.blogDir}/posts/${slug}.mdx`;
}

export async function buildPostFile(
  input: PostInput,
  known: KnownIds,
): Promise<{ ok: true; path: string; text: string } | { ok: false; errors: FieldError[] }> {
  const errors: FieldError[] = [];
  const badSlug = slugError(input.slug);
  if (badSlug) errors.push({ field: 'slug', message: badSlug });
  const path = postPath(badSlug ? 'post' : input.slug);

  const parsed = postFrontMatter.safeParse(ordered(input, KEYS));
  if (!parsed.success) errors.push(...issueErrors(parsed.error.issues, (p) => String(p[0] ?? 'front matter')));
  if (parsed.success) {
    const unknownAuthor = parsed.data.authorIds.find((id) => !known.authorIds.includes(id));
    if (unknownAuthor) errors.push({ field: 'authorIds', message: `unknown author "${unknownAuthor}" (not in authors.yaml)` });
    if (!known.categoryIds.includes(parsed.data.category)) {
      errors.push({ field: 'category', message: `unknown category "${parsed.data.category}" (not in categories.yaml)` });
    }
  }

  const body = fileBody(typeof input.body === 'string' ? input.body : '');
  try {
    // bodyLine 1: a refusal's line is the body's own, as the editor's text area counts. The dashboard's own rules run
    // after the blog's: nothing written through a form is code (body-rules.ts).
    await compileMdx(body, path, 1, { remarkPlugins: [[remarkBodyRules, { file: path }]] });
  } catch (error) {
    if (!(error instanceof BlogContentError)) throw error;
    errors.push({
      field: 'body',
      message: what(error),
      ...(error.line === undefined ? {} : { line: error.line }),
      ...(error instanceof BodyRefusal ? { code: error.code } : {}),
    });
  }
  if (errors.length || !parsed.success) return { ok: false, errors };

  const front = ordered(parsed.data as Record<string, unknown>, KEYS);
  const text = `---\n${stringify(front, YAML_OPTIONS)}---\n${body}`;
  // The file read back as createBlog reads it must be the same post, field for field and body for body.
  let back: PostInput | null = null;
  try {
    back = readPostFile(text, path);
  } catch {
    back = null;
  }
  if (!back || JSON.stringify(ordered(back, KEYS)) !== JSON.stringify(front) || back.body !== body) {
    return { ok: false, errors: [{ field: 'front matter', message: 'would not read back as written' }] };
  }
  return { ok: true, path, text };
}

/** A post file as the edit form takes it; throws the blog's own error for a file the blog would refuse. */
export function readPostFile(text: string, path: string): PostInput {
  const { data, body } = splitFrontMatter(text, path);
  const front = parseWith(postFrontMatter, data, path);
  const slug = (path.split('/').pop() ?? '').replace(/\.mdx$/, '');
  return { slug, ...(ordered(front as Record<string, unknown>, KEYS) as Omit<PostInput, 'slug' | 'body'>), body };
}

const PEOPLE = {
  authors: { schema: authorsFile, keys: ['id', 'name', 'bio', 'url', 'image'] },
  categories: { schema: categoriesFile, keys: ['id', 'name', 'description'] },
} as const;

/**
 * `authors.yaml` or `categories.yaml` from the dashboard's rows: a top-level list in the sample's key order, validated
 * as the blog validates it, ids unique. A refusal names the row and the field (`1.name`).
 */
export function buildPeopleFile(
  kind: 'authors' | 'categories',
  rows: unknown[],
): { ok: true; text: string } | { ok: false; errors: FieldError[] } {
  const { schema, keys } = PEOPLE[kind];
  const parsed = schema.safeParse(rows);
  if (!parsed.success) {
    return { ok: false, errors: issueErrors(parsed.error.issues, (p) => (p.length > 1 ? `${p[0]}.${p[1]}` : String(p[0] ?? kind))) };
  }
  const seen = new Set<string>();
  const errors: FieldError[] = [];
  parsed.data.forEach((row, i) => {
    if (seen.has(row.id)) errors.push({ field: `${i}.id`, message: `id "${row.id}" appears twice` });
    seen.add(row.id);
  });
  if (errors.length) return { ok: false, errors };
  const list = parsed.data.map((row) => ordered(row as Record<string, unknown>, keys));
  const text = stringify(list, YAML_OPTIONS);
  const file = `${ADMIN.blogDir}/${kind}.yaml`;
  let back: unknown;
  try {
    back = parseWith(schema, parseYaml(text, file, kind), file, kind);
  } catch {
    back = null;
  }
  if (JSON.stringify(back) !== JSON.stringify(list)) return { ok: false, errors: [{ field: kind, message: 'would not read back as written' }] };
  return { ok: true, text };
}
