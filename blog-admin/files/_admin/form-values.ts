// The forms' fields as the dashboard reads and draws them. A post form's values stay strings as typed, so a refused
// save gives back exactly what was typed; inputOf turns them into the PostInput the post file is built from. Tags are
// comma-separated (a tag cannot hold a comma here). This file imports no server module: the forms import its types.
import type { PostInput } from './post-file';

export type PostValues = {
  slug: string;
  title: string;
  description: string;
  publishedAt: string;
  updatedAt: string;
  authorIds: string[];
  category: string;
  tags: string;
  imageSrc: string;
  imageAlt: string;
  imageWidth: string;
  imageHeight: string;
  draft: boolean;
  lang: string;
  sourceName: string;
  sourceUrl: string;
  sourceCanonical: boolean;
  body: string;
};

export type AuthorValues = { id: string; name: string; bio: string; url: string };
export type CategoryValues = { id: string; name: string; description: string };
export type PersonValues = AuthorValues | CategoryValues;
export type PersonKind = 'author' | 'category';

/** A form field's text; a missing field, or one sent as a file, is ''. */
export function fieldText(form: FormData, key: string): string {
  const value = form.get(key);
  return typeof value === 'string' ? value : '';
}

/** The values of a new post: today's date, a draft, nothing else filled in. */
export function newPostValues(today: string): PostValues {
  return {
    slug: '',
    title: '',
    description: '',
    publishedAt: today,
    updatedAt: '',
    authorIds: [],
    category: '',
    tags: '',
    imageSrc: '',
    imageAlt: '',
    imageWidth: '',
    imageHeight: '',
    draft: true,
    lang: '',
    sourceName: '',
    sourceUrl: '',
    sourceCanonical: false,
    body: '',
  };
}

export function readPostValues(form: FormData): PostValues {
  const text = (key: string) => fieldText(form, key);
  return {
    slug: text('slug'),
    title: text('title'),
    description: text('description'),
    publishedAt: text('publishedAt'),
    updatedAt: text('updatedAt'),
    authorIds: form.getAll('authorIds').filter((value): value is string => typeof value === 'string'),
    category: text('category'),
    tags: text('tags'),
    imageSrc: text('imageSrc'),
    imageAlt: text('imageAlt'),
    imageWidth: text('imageWidth'),
    imageHeight: text('imageHeight'),
    draft: form.get('draft') !== null,
    lang: text('lang'),
    sourceName: text('sourceName'),
    sourceUrl: text('sourceUrl'),
    sourceCanonical: form.get('sourceCanonical') !== null,
    body: text('body'),
  };
}

// A whole number as typed, or NaN (which the blog's schema refuses, naming the field).
const whole = (text: string) => (/^[0-9]+$/.test(text.trim()) ? Number(text.trim()) : Number.NaN);

/** The post the values describe; an optional key left empty stays out (never an empty value). */
export function inputOf(values: PostValues): PostInput {
  const v = values;
  const hasImage = [v.imageSrc, v.imageAlt, v.imageWidth, v.imageHeight].some((text) => text.trim() !== '');
  const hasSource = v.sourceName.trim() !== '' || v.sourceUrl.trim() !== '';
  return {
    slug: v.slug.trim(),
    title: v.title,
    description: v.description,
    publishedAt: v.publishedAt.trim(),
    ...(v.updatedAt.trim() ? { updatedAt: v.updatedAt.trim() } : {}),
    authorIds: v.authorIds,
    category: v.category,
    tags: v.tags
      .split(',')
      .map((tag) => tag.trim())
      .filter(Boolean),
    ...(hasImage ? { image: { src: v.imageSrc.trim(), alt: v.imageAlt, width: whole(v.imageWidth), height: whole(v.imageHeight) } } : {}),
    draft: v.draft,
    ...(v.lang.trim() ? { lang: v.lang.trim() } : {}),
    ...(hasSource ? { source: { name: v.sourceName, url: v.sourceUrl.trim(), canonical: v.sourceCanonical } } : {}),
    body: v.body,
  };
}

/** A post as its form shows it. */
export function valuesOf(input: PostInput): PostValues {
  return {
    slug: input.slug,
    title: input.title,
    description: input.description,
    publishedAt: input.publishedAt,
    updatedAt: input.updatedAt ?? '',
    authorIds: [...input.authorIds],
    category: input.category,
    tags: input.tags.join(', '),
    imageSrc: input.image?.src ?? '',
    imageAlt: input.image?.alt ?? '',
    imageWidth: input.image ? String(input.image.width) : '',
    imageHeight: input.image ? String(input.image.height) : '',
    draft: input.draft,
    lang: input.lang ?? '',
    sourceName: input.source?.name ?? '',
    sourceUrl: input.source?.url ?? '',
    sourceCanonical: input.source?.canonical ?? false,
    body: input.body,
  };
}

export function readPersonValues(form: FormData, kind: PersonKind): PersonValues {
  const text = (key: string) => fieldText(form, key);
  return kind === 'author'
    ? { id: text('id'), name: text('name'), bio: text('bio'), url: text('url') }
    : { id: text('id'), name: text('name'), description: text('description') };
}
