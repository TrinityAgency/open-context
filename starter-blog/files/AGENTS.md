# AGENTS.md: how this site is put together

For whoever changes this site next, a person or a coding agent. Read it before changing pages, posts, facts or legal
text. Run `pnpm test && pnpm lint` after every change; both must pass.

## Where facts and text live

- **`src/content/site.ts`**: the facts, once. `SITE` (name, description, `url`), `CONTACT` (email, phone, address),
  and per language: `NAV` (main navigation), `CTA` (the header's button), `FOOTER_COLUMNS`, `LEGAL` (the footer's legal
  links), `CONSENT_CATEGORIES` (what the cookie banner asks for). `FORBIDDEN` lists phrases that must appear nowhere.
- **`src/content/blog.ts`**: the blog. `BLOG` (the posts folder, the blog's URL, posts per page and two switches for
  the post pages, `pager` and `authorBox`; see "The blog views"), `blog` (the loader
  every page reads), `paths` (the blog's URLs), `blogMetadata` (a page's metadata with the feed links) and, per
  language, `BLOG_TEXT`: the home page, index, post, author and category texts and the newsletter's heading.
- **`content/blog/<locale>/`**: the posts, authors and categories (see "Writing a post").
- **A part's `content.ts`**: the legal pages' and the not-found page's text (see "Parts" below).

Pages and components read these; they never copy a fact. `SITE_URL` in the environment overrides `SITE.url`.

## Writing a post

A post is one file, `content/blog/<locale>/posts/<slug>.mdx`: Markdown (MDX) with its settings at the top, between
two lines of three dashes. `content/blog/en/posts/writing-a-post.mdx` is a draft that shows every setting; copy it to
start a post.

- **The slug is the file name** and the address: `/blog/<slug>`. Lowercase letters and digits joined by single
  hyphens (`^[a-z0-9]+(?:-[a-z0-9]+)*$`). `page`, `author` and `category` are reserved: the blog's own routes use them.
  Files in `posts/` that do not end in `.mdx` are ignored.
- **The settings** are the post's fields, nothing else (an unknown key stops the build):

  | Key | |
  |---|---|
  | `title` | required, up to 200 characters |
  | `description` | required, up to 500; shown on cards, in feeds and to search engines |
  | `publishedAt` | required: `2026-03-01` (counts from 00:00 UTC that day) or `2026-03-01T09:00:00+01:00` (an offset is required) |
  | `updatedAt` | optional, never before `publishedAt` |
  | `authorIds` | required: one or more ids from `authors.yaml` |
  | `category` | required: one id from `categories.yaml` |
  | `tags` | optional list; related posts share tags or the category |
  | `image` | optional: `{ src, alt, width, height }`, the picture at the top and in shares |
  | `draft` | optional: `true` keeps the post off every page, feed and the sitemap |
  | `lang` | optional: the post's language when it is not the site's, a tag such as `de` or `en-GB`. The post's title, description, picture, contents and text carry it, so screen readers and hyphenation read them right; the page's own words stay in the site's language |
  | `source` | optional: where the post first appeared, `{ name, url, canonical }` (`url` an `https://` address). The post links it under its dates ("First published in …"); `canonical: true` makes that address the post's canonical URL, for search engines (default `false`) |

  `readingMinutes` is computed from the text.
- **Drafts and scheduling:** a post is on the site when `draft` is not `true` and `publishedAt` has passed. The site is
  built ahead of time, so a scheduled post appears at the **first build after its date**: rebuild then, or let the
  hosting rebuild on a schedule. Drafts and scheduled posts are checked in full at every build, settings and text: one
  broken file stops the build now, not the first build after its date.
- **Images** go in `public/blog/` and are referenced from the root: `![What it shows](/blog/picture.svg)` in the text,
  `src: /blog/picture.svg` in `image`. Images in the text load when they scroll into view.
- **What the build refuses, and why:** anything in a post that would load from another host, and what cannot be
  checked. In detail (`src/utils/blog-content/README.md`, "Notes", is the full list): an image, video or frame
  address on another host or computed (`![](https://…)`, `<img src="//…">`, `<iframe src="https://…">`,
  `src={…}`, also `srcSet`, `poster`, `data`, `background`, SVG `href`/`xlinkHref`, in any letter case); the
  elements `script`, `style`, `link` (a pasted font or stylesheet snippet), `meta`, `base`, `object`, `embed`;
  `srcDoc`; `url()` in a `style`; a spread `{...props}`; JSX inside `{ }`; `import`/`export`; and an `image.src` on
  another host. A post is code (MDX runs JSX), and anything loaded from another host would be requested before the
  visitor agreed to it (see "Consent"). Links (`href` on `a`) to other sites are fine. Every refusal names the file
  and line: `<file>:<line>: <field>: <problem>`. The refusals catch accidents, not intent: posts must come from the
  people who run the site, never from visitors.

**`authors.yaml`** lists the authors: `id`, `name`, optional `bio` (a blank line starts a paragraph), `url` (a path
on this site or an `https://` address) and `image`. **`categories.yaml`** lists the categories: `id`, `name`,
optional `description`. Each author and each category gets a page, with or without posts; a post that names an id
missing from the list stops the build. Ids are URL segments and stay English in every language.

## The language switch

`src/content/locale.ts` holds `LOCALE`, `'en'` by default. Set it to `'de'` and every text, label, date and number
format and the page's `lang` switch to German, and the blog reads `content/blog/de/` instead of `content/blog/en/`
(`BLOG.dir` follows `LOCALE`); nothing else needs to change. Every entry in `site.ts` and `blog.ts` exists in both
languages, and every part ships both label sets. Post slugs are content: the German posts have German slugs.

Routes stay English in both languages (`/blog`, `/imprint`, `/privacy`, `/terms`). For German paths, rename the route
folders under `src/app/` (for example `imprint` to `impressum`), then update the hrefs in `NAV`, `LEGAL`,
`FOOTER_COLUMNS` and `CTA`, the `PAGES` list in `src/app/sitemap.ts`, and the links in
`src/app/_page-404-error/content.ts`. `pnpm test` fails until the links and the sitemap agree. To move the blog
itself, see "Moving the blog".

## The feeds

`src/app/feed.xml/route.ts` (RSS 2.0) and `src/app/atom.xml/route.ts` (Atom) list the newest 20 visible posts with
their title, date and description; readers follow the link to read the post. They are written at build time
(`dynamic = 'force-static'`) with absolute links on `SITE_URL`, else `SITE.url`. Every page names them in its head
(`metadata.alternates.types`): the layout does it for pages without a canonical URL, and `blogMetadata` for the rest,
because Next replaces the layout's `alternates` with a page's own. A new page whose metadata sets `alternates` (a
canonical URL) loses the feed links unless it uses `blogMetadata`. The footer links both feeds; the sitemap does not
list them (they are not pages).

## Moving the blog

The blog lives at `/blog`. To serve it elsewhere, say `/journal`: rename the folder `src/app/blog` to
`src/app/journal`, set `BLOG.base` to `'/journal'` in `src/content/blog.ts`, and update `NAV`, `FOOTER_COLUMNS` and
`PAGES` in `src/app/sitemap.ts`. Every link, feed entry and sitemap entry comes from `paths`, so they follow.

## The blog views

The blog's pages are this site's own code, derived from the website kit's page templates; they hold the same markup (the
templates' `var(--oc-…)` classes written as `design-tokens`' utilities), read the parts in `src/` (each part once) and
take their text from `src/content/blog.ts`:

| View | Route files | Derived from |
|---|---|---|
| `src/components/blog/blog-index.tsx` | `src/app/blog/page.tsx`, `src/app/blog/page/[page]/page.tsx` | `blog-index-page` 2.0.0 |
| `src/components/blog/post-page.tsx`, `table-of-contents.tsx`, `reading-progress.tsx`, `author-box.tsx`, `post-neighbours.ts` | `src/app/blog/[slug]/page.tsx` | `blog-post-page` 2.1.0 (plus the newsletter beside the post) |
| `src/components/blog/author-page.tsx` | `src/app/blog/author/[author]/page.tsx` | `blog-author-page` 2.0.0 |
| `src/components/blog/category-page.tsx` | `src/app/blog/category/[category]/page.tsx`, `…/page/[page]/page.tsx` | `blog-category-page` 3.0.0 |

Change them here as you like: they are not parts. Every blog route is built ahead (`generateStaticParams`,
`dynamicParams = false`), so an unknown slug, id or page number answers 404.

Two switches in `BLOG`, both off as shipped: `pager: true` links the older and the newer post at the end of every
post; `authorBox: true` shows "Written by" after the share links, with each author's portrait, bio and website (the
`image`, `bio` and `url` in `authors.yaml`). A post's metadata (`postMetadata` in `post-page.tsx`) takes the canonical
URL from its `source` when the post asks for it.

A route that reads posts **at request time** instead (for example with `export const revalidate = 3600`) also needs
the post files in the standalone server: add `outputFileTracingIncludes: { '/blog/**': ['./content/blog/**'] }` to
`next.config.ts`, or the server finds no posts. The routes as shipped read them only at build time.

## The newsletter

`NewsletterCta` (`src/components/blog-newsletter-cta`) sits on the home page (`id="newsletter"`, the target of the
header's Subscribe link) and beside every post on wide screens. Its form posts to the server action
`src/app/newsletter-action.ts`, which checks the address and calls `subscribe(email)` from
`src/content/subscribe.ts`. **Replace `subscribe()`** with a call to your provider; as shipped it only logs in
development and refuses in production (so the form answers "did not work" instead of a false "subscribed"). Double
opt-in (the confirmation email) is the provider's job: switch it on there, and change the part's `subscribed` label
to "check your inbox" through the `labels` prop. To drop the newsletter, remove `NewsletterCta` from
`src/components/home-page.tsx` and `src/components/blog/post-page.tsx`, change `CTA` in `site.ts`, and delete
`newsletter-action.ts` and `subscribe.ts`.

## Adding a page

1. A route folder under `src/app/`, e.g. `src/app/about/page.tsx`. The page renders `<main id="main" tabIndex={-1}>`
   (the skip link's target) with exactly one `h1`; the layout brings the header and footer.
2. `export const metadata = blogMetadata({ path, title, description })` (from `src/content/blog.ts`), in both
   languages' text; the layout adds `| <company>` to the title.
3. A `NAV` entry in `src/content/site.ts`, in both languages, if it belongs in the navigation.
4. Its path in `PAGES` in `src/app/sitemap.ts`. `src/app/pages.test.tsx` fails when a `NAV`, `CTA`, `LEGAL` or footer
   link points at a route the sitemap does not list.
5. Its text in both languages, next to the other content in `src/content/`.
6. Its route in the `route modules` list of `src/app/pages.test.tsx`, which renders every route inside the
   consent provider, as the layout does.

A page of your own that arranges parts is this route file alone: its default export renders `main` with the parts,
their text from `src/content/`, and nothing else of yours (no view component, no helper; see "Growing with the kit").

## Parts

These folders are published templates, copied in unchanged at the version shown. Do not edit them in place: an edit
is lost the next time the template is installed, and it is no longer the proven template.

| Folder | Template | Version |
|---|---|---|
| `src/design-system/design-tokens` | `design-tokens` | 2.1.0 |
| `src/components/site-header` | `site-header` | 2.0.1 |
| `src/components/site-footer` | `site-footer` | 2.0.0 |
| `src/modules/site-cookie-consent` | `site-cookie-consent` | 2.1.0 |
| `src/utils/site-seo` | `site-seo` | 1.1.0 |
| `src/components/component-pagination` | `component-pagination` | 2.0.0 |
| `src/components/component-breadcrumbs` | `component-breadcrumbs` | 2.0.0 |
| `src/utils/blog-content` | `blog-content` | 2.1.0 |
| `src/utils/blog-rss-sitemap` | `blog-rss-sitemap` | 1.0.0 |
| `src/components/blog-card` | `blog-card` | 2.1.0 |
| `src/components/blog-newsletter-cta` | `blog-newsletter-cta` | 2.0.0 |
| `src/components/blog-share-buttons` | `blog-share-buttons` | 3.0.0 |
| `src/app/_page-legal-imprint` | `page-legal-imprint` | 2.0.0 |
| `src/app/_page-legal-privacy` | `page-legal-privacy` | 2.0.0 |
| `src/app/_page-legal-terms` | `page-legal-terms` | 2.0.0 |
| `src/app/_page-404-error` | `page-404-error` | 2.0.0 |

The exception is a part's `content.ts`: the legal pages' and the not-found page's text is yours to replace there.

To change a part's behaviour, change it through its props (its `layout` among them: a part's `README.md` lists its
layouts, where it has any), labels and content from your own code first. If that is not enough, the change belongs in
the template: change it there, then install it again into its folder, e.g.
`npx @trinity369/use blog-card --dir src/components/blog-card`. An install overwrites the folder's files, so save a
legal or not-found part's `content.ts` first and put it back after. Folders starting with `_` are private to Next: they
hold views, and the short route files (`src/app/imprint/page.tsx`, `not-found.tsx`, `error.tsx`, …) render them with
`LOCALE`.

## Growing with the kit

The website kit is a set of published templates (family `site`): sections, components, pages and the legal pages,
each proven on its own; the folders under "Parts" are some of them. Find more with
`npx @trinity369/use search <words>`, read one with `npx @trinity369/use info <slug>`, and install from this folder
(the site's root), so the record of what was installed (`.open-context.json`) stays with the site:

- **A component or a section** into its own folder:
  `npx @trinity369/use <slug> --dir src/components/<slug>`, then import it from `@/components/<slug>/…`. The
  sections a company site most often adds install this way: `section-team`, `section-process`,
  `section-references`, `section-gallery`, `section-location` (address, hours and a map) and `section-video`. The
  map and the video are embeds: see "Consent".
- **The two pieces of chrome** go in `src/app/layout.tsx`, after installing each into `src/components/<slug>`, both
  inside `ConsentProvider`: `site-announcement-bar` right after `<Header … />`, and `site-call-button` right after
  `<SiteFooter … />`. While the cookie banner is up the call button is not drawn; it appears once the visitor has
  chosen.
- **A page** into a private folder, as the legal pages are: `npx @trinity369/use <slug> --dir src/app/_<slug>` (a
  folder whose name starts with `_` is never a route). Its text is its `content.ts` (`META` and `CONTENT`, both
  languages), the one file of it you write in. Then its route, as "Adding a page" says: `src/app/<route>/page.tsx`
  sets `export const metadata = blogMetadata({ path: '/<route>', ...META[LOCALE] })` and renders the part's page with
  this site's `LOCALE` (`<FaqPage locale={LOCALE} />`; the part's `README.md` names it). One exception:
  `page-coming-soon` says `noindex`, so it is never added to `PAGES` and never linked from `NAV` or the footer (to make
  it the whole site until launch, render it from `src/app/page.tsx`; its `README.md` says how).
- **The services pages** (`page-services`: an overview with a card per service, and a page per service) are a route
  folder, not a private one, since every service is a page of its own:
  `npx @trinity369/use page-services --dir src/app/services`. Its `content.ts` is yours to write in: `SERVICES_BASE` is
  the folder's path (`'/services'`), `LOCALE` the site's (`import { LOCALE } from '@/content/locale';` and
  `export { LOCALE };` in place of its own line), `SITE_URL` the address in `SITE.url` (written out: `site.ts` imports
  this file for `NAV`, so it cannot import `siteUrl()` back), `META` the overview's title without the company's name
  (the layout adds it) and `CONTENT` the services, in both languages. Then, from `@/app/services/content` and
  `@/app/services/services`: an entry
  `servicesNav(CONTENT.en.services, SERVICES_BASE, 'Services', { overview: 'All services' })` in `NAV.en` and its German
  twin in `NAV.de` (the header draws the services as a sub-menu);
  `...servicePaths(CONTENT[LOCALE].services, SERVICES_BASE)` in `PAGES` in `src/app/sitemap.ts`; and the overview's
  route (`import Services from './services/page'`) in the route modules list of `src/app/pages.test.tsx`. Where the
  dashboard's route group already exists (below), the folder is `src/app/(site)/services`: install with
  `--dir 'src/app/(site)/services'` and import from `@/app/(site)/services/…` and `./(site)/services/page`. The overview
  takes the layout's metadata, the feed links among it; a service page sets its own canonical URL, so its head does not
  name the feeds.
- **The blog dashboard** (`blog-admin`): editors sign in at `/admin/blog` and write the posts, authors, categories and
  pictures through forms. `npx @trinity369/use blog-admin --dir src/app/admin/blog`, then:
  1. **Take it out of the site's frame.** The dashboard draws its own header and `main`, so the site's header, footer
     and cookie banner must not wrap it. Create `src/app/(site)/layout.tsx` (a folder in brackets is no part of an
     address) rendering what `src/app/layout.tsx` draws inside `<body>` around `children`: `ConsentProvider`, `Header`,
     the `div` and `SiteFooter`. `src/app/layout.tsx` keeps `metadata`, `<html>`, `<body>` and the JSON-LD and renders
     `children` alone. Move `page.tsx`, `error.tsx` and the route folders (`blog`, `imprint`, `privacy`, `terms`, your
     own and a page installed into its route, such as `services`) into `src/app/(site)/`; the dashboard (`admin`), the
     feeds, `sitemap.ts`, `robots.ts`, `newsletter-action.ts`, `not-found.tsx` and the `_` folders stay where they are.
     Imports follow the moved files: in a moved file, `./_page-…` and `../_page-…` become `@/app/_page-…`; elsewhere
     (`src/app/pages.test.tsx`, `sitemap.ts`, `src/content/site.ts`), a moved file's or folder's `./<name>…` and
     `@/app/<name>…` become `./(site)/<name>…` and `@/app/(site)/<name>…`; `pnpm typecheck` names any that is left.
     `src/app/not-found.tsx` draws its view inside the site's frame (`import SiteLayout from './(site)/layout';`,
     `<SiteLayout><NotFoundPage locale={LOCALE} /></SiteLayout>`), so a wrong address keeps the header and footer. From
     then on a new page's route folder goes in `src/app/(site)/` (a template's too: `--dir 'src/app/(site)/<folder>'`),
     and what this file says of the header, footer and banner in `src/app/layout.tsx` holds for
     `src/app/(site)/layout.tsx`.
  2. **Its `content.ts`:** `LOCALE` the site's (`import { LOCALE } from '@/content/locale';` and `export { LOCALE };`
     in place of its own line), `ADMIN.blogDir` the blog of the site's language (`` `content/blog/${LOCALE}` ``: one
     dashboard edits one blog), `ADMIN.siteName` the site's name (`SITE.name` from `@/content/site`). The pictures
     already live where it looks for them (`public/blog`, served at `/blog`).
  3. **The server's environment**, never the repository: `BLOG_ADMIN_USERS`, `BLOG_ADMIN_SECRET`, `BLOG_ADMIN_STORE`
     and the store's own variables (its `README.md`, "Configuration");
     `node src/app/admin/blog/_admin/hash-password.mjs` makes an editor's password hash. With the folder store under
     `pnpm start`, set `BLOG_ADMIN_FOLDER_ROOT` to the checkout's absolute path: the server runs in
     `.next/standalone`, which the next build replaces.
  4. **`next.config.ts`:** `experimental: { serverActions: { bodySizeLimit: '6mb' } }`, so pictures over 1 MB upload.

  It is linked from nowhere: never in `NAV`, `PAGES`, the sitemap or the footer (its pages say `noindex`). A save goes
  live with the site's next build (its `README.md`, "What goes live when").

Since CLI 1.3.0 an install without `--dir` also finds this site's `src/` folder and puts a page or component under it,
and `npx @trinity369/use info <slug>` lists a part's layouts (pass one as `layout="<id>"`). The commands here keep
`--dir`: it says exactly where a template lands.

An installed template is a copy of a published one. Change it through its props (its `layout` among them) and its
`content.ts`; an edit inside its files is lost the next time it is installed. Every part reads the design tokens, so
it takes the connected design without being edited. Add each new folder to the table under "Parts", with its
template and version.

**Arranging is all a site writes**, as the kit is proven: the owner's text and facts in `src/content/`, each entry
written out (no helper that builds entries), pictures in `public/`, the parts' props and their order on a page, and the
route, metadata, navigation, sitemap and test-list entries a new page needs. Nothing else is written: no component,
function, hook, event handler, `'use client'` file or test of your own (the starter's views and tests are its own glue).
Where the owner asks for something no part's props give, such as an announcement that ends by itself on a date, leave it
to the owner (the bar's line is removed when it is over) and say so: a part that is missing is a question for the kit,
not code in the site.

## The design

The site's colours, fonts and corners are the design tokens every Open Context part reads (`--oc-surface`,
`--oc-ink`, `--oc-brand`, … `--oc-radius`). `src/design-system/design-tokens/` (the `design-tokens` template, a part
of this site) defines them with neutral defaults; a connected design sets them in `src/design-system/generated/`.

- **Connect a design system** made on claude.ai with the `design-system-seed` skill
  (`npx @trinity369/use design-system-seed`): put the export, unchanged, under `design/export/`, copy
  `src/design-system/design-tokens/oc-map.example.json` to `design/oc-map.json` and map every contract token to the
  design's token that plays its role (`null` where the design has none), then run `pnpm design:sync`. It checks the
  map and that every text stays readable on its ground before it writes anything; a refusal names the pair, the theme
  and both colours, and is a question for whoever owns the design, never a reason to bend the map. This site already
  holds `design-tokens`, its config (`design-sync.config.json`) and the imports in `src/app/globals.css`, so the
  skill's install and loading steps are done.
- **The site's own code** names tokens with `design-tokens`' utilities: `bg-oc-surface`, `text-oc-ink`,
  `border-oc-line`, `rounded-oc-lg`, `font-oc-heading` (its `README.md` lists them all). Never a colour literal, a
  grey or other palette class, a radius from Tailwind's scale, `font-sans`, or a radius, font or variable in brackets
  that is no token (`rounded-[6px]`, `font-[Georgia]`, `bg-[var(--color-neutral-100)]`): `pnpm design:guards`
  refuses the colour literal, `src/design-system/tokens-only.test.ts` the rest, and `pnpm test` runs both.
- **Structure** is chosen with each installed part's `layout` prop (`layout="split"`, …); the part's `README.md`
  lists its layouts and what each draws. A part is never restyled with classes.
- **The design's own components** are optional. Wrappers in `src/components/ui/` that use the export's component
  classes need an `approved` list in `design-sync.config.json` (the components you agreed to use): `pnpm design:guards`
  refuses such a wrapper while the list is missing, and a class whose component is not on it. `README.md`, "The
  design", step 5, has the steps.
- **Never edit `src/design-system/generated/`**: `pnpm design:sync` writes it. To change the design, change it in
  Claude Design, export it again over `design/export/`, run `pnpm design:sync`, then `pnpm design:diff`.
  `README.md`, "The design", has the steps and the four `design:*` scripts.
- **Updating `design-tokens`**: install a newer one over its folder
  (`npx @trinity369/use design-tokens --dir src/design-system/design-tokens`), never edit it. Once a design is
  connected, the generated files change once after an update: `pnpm design:check` reports all three (`tokens.css`,
  `components.css`, `catalog.ts`) out of date until `pnpm design:sync` writes them again; commit what it writes.

## Consent: nothing from another host before a choice

The cookie banner (`src/modules/site-cookie-consent`, mounted in `src/app/layout.tsx`) shows until the visitor
chooses. Until then nothing non-essential is stored and nothing is requested from another host. The choice lives in
one first-party cookie, `site_consent`; the footer's "Cookie settings" button opens the choice again. The share links
under a post are plain links: nothing is loaded from a network until a visitor clicks one.

- **A kit part that embeds** (`section-location`'s map, `section-video`'s player) takes the gate as a prop: pass
  `Gate={ConsentGate}` (from `@/modules/site-cookie-consent`) from any page, a server page included, and it loads
  the embed only once the visitor allows its category (`category`, `"media"` unless you pass another; it must be one
  of `CONSENT_CATEGORIES`). It needs no client component of yours. Without `Gate` it never embeds: it links to the
  map or the video instead.
- **Any other embed from another host** (a map, a video, a font or script from a CDN) goes inside
  `<ConsentGate category="media" fallback={…}>`, **created in a client component** (`'use client'`). React's server
  renderer preloads every `<img>` and `<link>` it renders, even inside a gate that is still closed, so a gated embed
  written in a server component is requested before consent. The module's `README.md` shows the pattern. The build
  refuses embeds from another host in posts (see "Writing a post"); put such an embed in a component.
- **A new kind of use** (statistics, say) is a new entry in `CONSENT_CATEGORIES`, in both languages. Changing the list
  asks every visitor again.
- **A site that never stores anything and never loads from another host** needs no banner: remove `ConsentProvider`
  from `src/app/layout.tsx` (keep its children), drop `cookieSettings` from `SiteFooter`, and delete
  `src/modules/site-cookie-consent` and `CONSENT_CATEGORIES`. Add them back before the first embed.

## Legal text

The imprint, privacy notice and terms ship **structure and placeholders, not legal text**. Every `[[…]]` in their
`content.ts` is a placeholder, highlighted on the page until replaced. The text must come from the site's owner or
their counsel; nothing in these files is legal advice, and a coding agent must not write it. A newsletter usually
needs its own paragraph in the privacy notice (the provider, the double opt-in, how to unsubscribe).

While the site's URL is `https://example.com` (the sample), nothing complains about placeholders. Once it is your
domain (`SITE.url`, or `SITE_URL` as the build reads it):

- `pnpm build` refuses to render a legal page whose text in `LOCALE` still holds a `[[…]]`
  (`src/content/legal-guard.ts`, called by the three legal route files), so an unfinished imprint never goes live.
- `src/content/claims.test.ts` fails and names every legal `content.ts` that still holds one. It reads both
  languages: a site in one language also replaces the other language's placeholders (with its own text or a copy).

## What each guard test protects

| Test | Protects |
|---|---|
| `src/app/pages.test.tsx` | the home page has one `h1`, the newest posts and the `#newsletter` target, in both languages; every linked route but the feeds is in the sitemap; the footer links both feeds; the legal and not-found pages render `main#main` with one `h1` |
| `src/content/blog.test.ts` | both languages' posts load and render (headings, image, code block); drafts stay out of the posts and the sitemap; both feeds parse and list exactly the visible posts; `subscribe()` refuses in production until replaced |
| `src/components/blog/post-page.test.tsx` | a post in another language marks only its own text with its `lang`; a post's `source` is linked under its dates; the pager and the author box stay off as shipped and draw when switched on; the canonical URL follows `source` only when the post asks for it, and every post's head names the feeds |
| `src/content/claims.test.ts` | no source file or post states a `FORBIDDEN` phrase, however it is wrapped; no legal placeholder is left once the site has its own domain |
| `src/content/legal-guard.test.ts` | the build-time guard: legal placeholders render on the sample domain only |
| `src/design-system/tokens-only.test.ts` | the classes in every file under `src/` but the generated design files, the tests and the copy (`src/content/`, a part's `content.ts` and `labels`): no palette, white or black colour class, no radius from Tailwind's scale, no `font-sans` or `font-serif`, no radius, font or variable in brackets but a token (a step of `--oc-radius`, a weight or a contract font, an `--oc-*` variable); design-sync's guards report nothing |
| `pnpm design:check`, `pnpm design:guards` | the generated design files match the export (before the first export there is nothing to check); no colour literal, unknown wrapper class or hand-written vendor prefix under `src/`, and no wrapper over the design's component classes without an `approved` list in `design-sync.config.json` |
| `pnpm typecheck` | the whole site, parts included, type-checks strictly |
