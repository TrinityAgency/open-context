# Author Page

One page per blog author in a Next app: the name, a portrait, the bio, a website link, and every post that author
wrote, newest first. It installs as a route folder at `app/blog/author/[author]` (served at `/blog/author/<id>`).
Authors come from `content/blog/authors.yaml` at your project root; every author gets a page at `next build`, those
without posts too, and any other id answers 404.

Needs `@mdx-js/mdx` (3 or later), `yaml` (2 or later) and `zod` (3 or later) in your project.

## Usage

1. List the authors in `content/blog/authors.yaml` (`id`, `name`, and optionally `bio`, `url`, `image`); posts name
   them in `authorIds`. The format is in `_parts/blog-content/README.md`. A blank line in `bio` starts a new
   paragraph (use a YAML block, `bio: |`).
2. Edit `content.ts`: `META[…].description` is the page description for an author without a bio, and `BLOG` holds
   the posts folder and the blog's URL.
3. Pick the language: `LOCALE` in `content.ts` is `'en'` (the default) or `'de'` (the German set). Set `lang` on
   `<html>` in your root layout to match. Routes stay English in both.

**The other blog pages.** The cards link to `/blog/<slug>`, the last link to `/blog`. Install `blog-index-page`,
`blog-post-page` and `blog-category-page` beside this one and the four form one blog; the post page links each
author's name here.

**Another URL.** Move the folder (e.g. to `app/journal/author/[author]`) and set `BLOG.base` to match (`/journal`).
Keep `BLOG.base` equal in every blog page.

The page body is `AuthorPage({ locale, author, blog? })` in `author-page.tsx`; `page.tsx` builds the routes and the
metadata, and renders the body with `LOCALE`. A site that keeps its locale elsewhere renders the body itself:

```tsx
import { AuthorPage } from '@/app/blog/author/[author]/author-page';

export default async function Author({ params }: { params: Promise<{ author: string }> }) {
  const { author } = await params;
  return <AuthorPage locale="de" author={author} />;
}
```

`@/` is your project's own import alias (the project root, or `src/`); adjust the path to where the files landed.

## What is inside

| File | |
|---|---|
| `page.tsx` | the route: `generateStaticParams` over every author, `dynamicParams = false`, `generateMetadata` (the name; the bio's first paragraph as description) and the page |
| `author-page.tsx` | `AuthorPage` and `bioParagraphs`, with Next's `Link` |
| `content.ts` | `LOCALE`, `META` and `BLOG` |
| `labels.ts`, `labels.de.ts` | the page's own labels |
| `_parts/blog-content` | a copy of `blog-content` 2.1.0, byte for byte: reads and checks the posts and authors |
| `_parts/blog-card` | a copy of `blog-card` 2.1.0: one card |

Each `_parts` folder has its own README. The folders start with an underscore, so Next never serves them as routes.

## Brand

The page's own markup reads these design tokens (CSS custom properties of the Open Context token contract, version 1);
each part in `_parts/` reads its own (see its README). Unset, each falls back to the neutral value in brackets, so the
page looks the same as before with no design system loaded.

| Token | Used for | Without a design system |
|---|---|---|
| `--oc-ink` | the name, the links, "Posts" | `oklch(20.5% 0 none)` |
| `--oc-ink-body` | the bio, the empty text | `oklch(37.1% 0 none)` |
| `--oc-focus` | the focus ring | `oklch(20.5% 0 none)` |
| `--oc-font-heading` | the name, "Posts" | the page's font |

To set them from a claude.ai design system, use the `design-tokens` template (its `design-sync.mjs` writes them as
aliases of your design's own tokens, light and dark, and checks every pair the page and its parts draw) and the
`design-system-seed` skill. To set them by hand, declare them once in your global stylesheet, e.g.
`:root { --oc-brand: #0b5cad; --oc-on-brand: #fff; }`.

## Props

`AuthorPage`:

| Prop | Type | Default | |
|---|---|---|---|
| `locale` | `'en' \| 'de'` | | picks the labels and the date format |
| `author` | `string` | | the author's id; an unknown id calls `notFound()` |
| `blog` | `Blog` | the posts in `BLOG.dir` | another source, e.g. `createBlog({ dir, includeDrafts: true })` for a preview |

## Labels

The page's own (`labels.ts`, German in `labels.de.ts`), picked by `locale`:

| Key | English | German |
|---|---|---|
| `website` | Website | Website |
| `posts` | Posts by {name} | Beiträge von {name} |
| `empty` | No posts yet. | Noch keine Beiträge. |
| `all` | All posts | Alle Beiträge |

The cards use `_parts/blog-card`'s label sets, picked by the same `locale`.

## Keyboard and screen readers

- One `main` landmark (`id="main"`, the target of a skip link) with exactly one `h1`, the author's name.
- The portrait's `alt` comes from `authors.yaml` (`image.alt`).
- The posts are a region named by their `h2`; each card is an `article` named by its title, an `h3`.
- A website on your own site (`/about`) is a Next link; one on another host is a plain link with
  `rel="noopener noreferrer"`.

## Client islands

None.

## Notes

- The list is not paged: every visible post of the author, newest first. Drafts and posts dated in the future are
  left out until the first build after their date.
- An author id must be lowercase letters, digits and hyphens; it is the URL segment and stays English in both
  languages.
- The portrait renders as a plain `img`; images live in `public/`.
- Every colour is a design token (Brand), with every margin and box set on the element, so it looks the same with or
  without Tailwind's preflight. A word wider than the screen breaks instead of running off it.
- **From 1.x:** the props, the route and `content.ts` are the same; the page and its parts draw in your design tokens.
- **From 2.0:** the props, the route and `content.ts` are the same, and so is the look. A post written in another
  language than the site (front matter `lang`, see `_parts/blog-content/README.md`) gets a card whose title,
  description and picture carry that language. A re-install replaces the part copies in `_parts/` in place.
