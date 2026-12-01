# Blog Index Page

The front page of a blog in a Next app: a title, an intro, a category filter, the posts as cards (newest first, nine
to a page) and page links. It installs as a route folder at `app/blog` (served at `/blog`, then `/blog/page/2`, …).
The posts are MDX files in `content/blog/` at your project root, read and checked at build time, so every page is
static HTML and ships no JavaScript of its own.

Needs `@mdx-js/mdx` (3 or later), `yaml` (2 or later) and `zod` (3 or later) in your project.

## Usage

1. Write posts: `content/blog/posts/<slug>.mdx`, with `content/blog/authors.yaml` and `content/blog/categories.yaml`
   beside them. The format, and what the build refuses, is in `_parts/blog-content/README.md`. Without a
   `content/blog` folder the page shows its empty text.
2. Edit `content.ts`: the page's title and description (`META`), its visible text (`CONTENT`), and `BLOG`: the posts
   folder (`dir`), the blog's URL (`base`) and posts per page (`perPage`).
3. Pick the language: `LOCALE` in `content.ts` is `'en'` (the default) or `'de'` (the German set). Set `lang` on
   `<html>` in your root layout to match. Routes stay English in both.

**The other blog pages.** The cards link to `/blog/<slug>`, the filter to `/blog/category/<id>`. Install
`blog-post-page`, `blog-category-page` and `blog-author-page` beside this one and the four form one blog; without
them those links answer 404.

**Another URL.** Move the folder (e.g. to `app/journal`) and set `BLOG.base` to match (`/journal`). The other blog
pages each have a `BLOG.base` of their own: keep them all equal.

The page body is `BlogIndexPage({ locale, page, blog? })` in `blog-index.tsx`; the route files only render it with
`LOCALE`. A site that keeps its locale elsewhere renders the body itself:

```tsx
import { BlogIndexPage } from '@/app/blog/blog-index';

export default function Blog() {
  return <BlogIndexPage locale="de" page={1} />;
}
```

`@/` is your project's own import alias (the project root, or `src/`); adjust the path to where the files landed.

## What is inside

| File | |
|---|---|
| `page.tsx` | `/blog`: `metadata` and page 1, in `LOCALE` |
| `page/[page]/page.tsx` | `/blog/page/<n>`: pages 2… are built ahead (`generateStaticParams`); any other number answers 404 |
| `blog-index.tsx` | `BlogIndexPage`: the filter, the cards and the page links, with Next's `Link` |
| `content.ts` | `LOCALE`, `META`, `CONTENT` (English and German) and `BLOG` |
| `labels.ts`, `labels.de.ts` | the page's own labels |
| `_parts/blog-content` | a copy of `blog-content` 2.1.0, byte for byte: reads and checks the posts |
| `_parts/blog-card` | a copy of `blog-card` 2.1.0: one card |
| `_parts/component-pagination` | a copy of `component-pagination` 2.0.0: the page links |

Each `_parts` folder has its own README. The folders start with an underscore, so Next never serves them as routes.

## Brand

The page's own markup reads these design tokens (CSS custom properties of the Open Context token contract, version 1);
each part in `_parts/` reads its own (see its README). Unset, each falls back to the neutral value in brackets, so the
page looks the same as before with no design system loaded.

| Token | Used for | Without a design system |
|---|---|---|
| `--oc-surface` | another filter chip's ground | `#fff` |
| `--oc-line-strong` | another filter chip's border | `oklch(87% 0 none)` |
| `--oc-ink` | the title, a filter chip's text, its border under the pointer | `oklch(20.5% 0 none)` |
| `--oc-ink-body` | the intro, the empty text | `oklch(37.1% 0 none)` |
| `--oc-brand`, `--oc-on-brand` | the current filter chip ("All posts") and its text | `oklch(20.5% 0 none)`, `#fff` |
| `--oc-focus` | the focus ring | `oklch(20.5% 0 none)` |
| `--oc-font-heading` | the title | the page's font |
| `--oc-font-body` | the filter chips | the page's font |

To set them from a claude.ai design system, use the `design-tokens` template (its `design-sync.mjs` writes them as
aliases of your design's own tokens, light and dark, and checks every pair the page and its parts draw) and the
`design-system-seed` skill. To set them by hand, declare them once in your global stylesheet, e.g.
`:root { --oc-brand: #0b5cad; --oc-on-brand: #fff; }`.

## Props

`BlogIndexPage`:

| Prop | Type | Default | |
|---|---|---|---|
| `locale` | `'en' \| 'de'` | | picks the text, the labels and the date format |
| `page` | `number` | | 1-based; a page past the last, or not a whole number, calls `notFound()` |
| `blog` | `Blog` | the posts in `BLOG.dir` | another source, e.g. `createBlog({ dir, includeDrafts: true })` for a preview |

## Labels

The page's own (`labels.ts`, German in `labels.de.ts`), picked by `locale`:

| Key | English | German |
|---|---|---|
| `filter` | Categories | Kategorien |
| `all` | All posts | Alle Beiträge |
| `page` | Page n (in the browser title of page 2…) | Seite n |

The cards and the page links use their parts' label sets (`_parts/blog-card/labels*.ts`,
`_parts/component-pagination/labels*.ts`), picked by the same `locale`.

## Keyboard and screen readers

- One `main` landmark (`id="main"`, the target of a skip link) with exactly one `h1`.
- The filter is a navigation landmark named "Categories". "All posts" carries `aria-current`: `page` on `/blog`,
  `true` on the later pages, where it is still the filter's choice.
- Each card is an `article` named by its title, an `h2` linking to the post.
- The page links are a navigation landmark named "Pagination"; the current page carries `aria-current="page"`.

## Client islands

None.

## Notes

- Drafts and posts dated in the future are left out. Pages are built at `next build`, so a scheduled post appears
  with the first build after its date: rebuild on a schedule (a daily deploy) if you schedule posts.
- A post file the build cannot read stops the build with the file and line: a broken draft too, since it is a file
  in your repository.
- Card images render as plain `img` elements; posts' images live in `public/`.
- Every colour is a design token (Brand), with every margin and box set on the element, so it looks the same with or
  without Tailwind's preflight. A word wider than the screen breaks instead of running off it.
- **From 1.x:** the props, routes and `content.ts` are the same; the page and its parts draw in your design tokens,
  and a filter chip with a long category name wraps inside itself instead of running past the screen.
- **From 2.0:** the props, routes and `content.ts` are the same, and so is the look. A post written in another
  language than the site (front matter `lang`, see `_parts/blog-content/README.md`) gets a card whose title,
  description and picture carry that language. A re-install replaces the part copies in `_parts/` in place.
