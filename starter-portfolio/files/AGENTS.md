# AGENTS.md: how this site is put together

For whoever changes this site next, a person or a coding agent. Read it before changing pages, posts, facts or legal
text, and before writing a project. Run `pnpm test && pnpm lint` after every change; both must pass.

## Where facts and text live

- **`src/content/site.ts`**: the facts, once. `SITE` (name, description, `url`), `CONTACT` (email, phone, address),
  and per language: `NAV` (main navigation), `CTA` (the header's button), `FOOTER_COLUMNS`, `LEGAL` (the footer's legal
  links), `CONSENT_CATEGORIES` (what the cookie banner asks for). `FORBIDDEN` lists phrases that must appear nowhere.
- **`src/content/home.ts`**: the home page's text per language, `HOME`, section by section.
- **`src/content/pages.ts`**: the services, about and contact pages' text per language (`SERVICES_PAGE`,
  `ABOUT_PAGE`, `CONTACT_PAGE`), each with its `meta` (title and description).
- **`src/content/contact.ts`**: what the contact page shows: `CONTACT_PAGE`'s text with `CONTACT` and the privacy
  link from `LEGAL`.
- **`src/content/blog.ts`**: the blog. `BLOG` (the posts folder, the blog's URL, posts per page and two switches for
  the post pages, `pager` and `authorBox`; see "The blog views"), `blog` (the loader
  every page reads), `paths` (the blog's URLs), `blogMetadata` (a page's metadata with the feed links) and, per
  language, `BLOG_TEXT`: the index, post, author and category texts and the newsletter's heading.
- **`src/content/work.ts`**: the work. `WORK` (the projects folder and the work's URL), `work` (the loader every work
  page reads), `workPaths` (the work's URLs), `moreWork` and, per language, `WORK_TEXT`: the work pages' text.
- **`content/blog/<locale>/`**: the posts, authors and categories (see "Writing a post").
- **`content/work/<locale>/`**: the projects, the people and the disciplines (see "Writing a project").
- **A part's `content.ts`**: the legal pages' and the not-found page's text (see "Parts" below).

Pages and components read these; they never copy a fact. `SITE_URL` in the environment overrides `SITE.url`.

## The pages

The services and about pages are this site's own code, derived from the website kit's page templates: the same markup
(the templates' `var(--oc-…)` classes written as `design-tokens`' utilities), the sections from
`src/components/section-*` (each part once), the text from `src/content/pages.ts`. Change them here as you like: they
are not parts.

| View | Route | Derived from |
|---|---|---|
| `src/components/home-page.tsx` | `src/app/page.tsx` | `starter-landing-page` 2.0.0's home page: hero, logos, testimonials and call to action, plus the newest projects |
| `src/components/services-page.tsx` | `src/app/services/page.tsx` | `page-features` 2.0.0, plus `section-faq` with the questions as FAQPage data |
| `src/components/about/about-page.tsx`, `about-story.tsx`, `team-grid.tsx`, `site-types.ts` | `src/app/about/page.tsx` | `page-about` 2.0.0 |

The contact page is a part with logic of its own; its route renders the part's view:

| Route | Renders | Part |
|---|---|---|
| `src/app/contact/page.tsx` | `ContactView` with `contactContent(LOCALE)` | `src/app/_page-contact` (`page-contact` 2.1.0) |

The work's pages are this site's own code too: see "The work views".

## The contact form

`/contact` shows the form, the email, phone and address from `CONTACT` in `site.ts`, and a link to a map. The form
works without JavaScript: the server action (`src/app/_page-contact/actions.ts`) checks the fields, quietly drops
spam (a hidden field, and a form sent within three seconds of opening the page) and hands the message to `deliver()`.

- **Replace `deliver()`** in `src/app/_page-contact/deliver.ts` with your email service, database or help desk. As
  shipped it logs in development and refuses in production, so the form answers "could not be sent" and keeps what
  was typed, instead of dropping messages silently.
- **A phone field** is off as shipped. `src/app/_page-contact/form-config.ts` switches it on (`phone: 'optional'`, a
  field that may stay empty, or `'required'`); the form and the server action both read that file, so the server
  checks exactly what the form shows. `deliver()` then gets `message.phone` when the visitor filled it in: pass it on
  (the part's `README.md` shows how).
- **The part's `content.ts` is not read.** The page's text is `CONTACT_PAGE` in `src/content/pages.ts`, the facts
  are `CONTACT` in `site.ts`; `src/content/contact.ts` puts them together.
- **The map is a link** (OpenStreetMap, built from `CONTACT.address`), so nothing loads from another host. To embed
  a map, render it inside `ConsentGate` in a client component and pass it as `ContactView`'s `map` prop (see
  "Consent" and `src/app/_page-contact/README.md`).
- The route is rendered per request (`export const dynamic = 'force-dynamic'`), so the time check starts when a
  visitor opens the page.

## Writing a project

The work is a second collection, read by the blog's loader (`src/utils/blog-content`) from `content/work/<locale>/`
instead of `content/blog/<locale>/`. A project is one file, `content/work/<locale>/posts/<slug>.mdx`, written exactly
like a post: the format, drafts and scheduling, images and what the build refuses are as in "Writing a post".
`content/work/en/posts/project-template.mdx` is a draft that shows every setting; copy it to start a project. The
folder is called `posts` because the loader reads that folder name; the project's address is `/work/<slug>`.

A project has a post's settings, read as project fields:

| Key | For a project |
|---|---|
| `title`, `description` | the project's name and one or two sentences, on the cards and to search engines |
| `publishedAt` | when it was finished: the cards show the year, the project page the month and year; the newest come first |
| `updatedAt` | optional, as for a post; not shown |
| `authorIds` | the people who worked on it, ids from `content/work/<locale>/authors.yaml`; their names show on the project page (people have no pages of their own: they are on the about page) |
| `category` | the discipline, an id from `content/work/<locale>/categories.yaml`; each discipline with a project gets a page at `/work/category/<id>` |
| `tags` | optional; not shown |
| `image` | the cover, a file in `public/work/`: on the cards and at the top of the page |
| `draft` | optional: `true` keeps the project off every page and the sitemap |

**Client, role and links have no settings.** They go at the top of the text, as a short list
(`- **Client:** …`, `- **Our part:** …`, `- **Link:** [the live site](https://…)`). A setting the list does not know,
such as `client:`, `year:` or `url:`, stops the build and names the file and the setting
(`src/content/work.test.ts` proves it), so a project never carries a field the pages do not show.

Projects never appear in the feeds. The sitemap lists every visible project and every discipline that has one.

**Your projects and the tests.** `src/content/work.test.ts` checks whatever projects there are: known disciplines and
people, a cover file in `public/work/` (any image type), the links, the feeds and the sitemap. Its last block, "The
sample work", checks the sample projects that ship with the starter: projects of your own beside them pass, and when
you delete the samples you delete that block too (down to the end of the file). `src/content/blog.test.ts` checks the
sample posts: three per language, two authors, two categories, and that each post renders headings, an SVG picture
and a code block. When you replace the sample posts, change those checks to fit yours; keep the rest (drafts, the
sitemap, the feeds, `subscribe()`).

## The work views

The work's pages are this site's own code, derived from the blog's page templates (the same markup, the templates'
`var(--oc-…)` classes written as `design-tokens`' utilities). They read the work through `src/content/work.ts` and take
their text from `WORK_TEXT`:

| View | Route files | Derived from |
|---|---|---|
| `src/components/work/work-index.tsx` | `src/app/work/page.tsx`, `src/app/work/category/[category]/page.tsx` | `blog-index-page` 2.0.0 and `blog-category-page` 3.0.0: unpaged, the filter lists every discipline with a project |
| `src/components/work/project-page.tsx` | `src/app/work/[slug]/page.tsx` | `blog-post-page` 2.0.0 without reading time, table of contents, share links and author pages; "More work" from `moreWork` (the same discipline first) |
| `src/components/work/project-card.tsx` | the cards on the work pages and the home page | `blog-card` 2.0.0, with the year instead of the date, reading time and authors |

Change them as you like: they are not parts. Every work route is built ahead (`generateStaticParams`,
`dynamicParams = false`), so an unknown slug or discipline answers 404. The lists are not paged: a portfolio holds
tens of projects. For hundreds, page them as the blog index does (`paginate` and `pageParams` from
`src/utils/blog-content/collection.ts`).

## Moving the work

The work lives at `/work`. To serve it elsewhere, say `/projects`: rename the folder `src/app/work` to
`src/app/projects`, set `WORK.base` to `'/projects'` in `src/content/work.ts`, and update `NAV`, `FOOTER_COLUMNS`, the
links in `src/content/home.ts`, and `PAGES` in `src/app/sitemap.ts`. Every project and discipline link and sitemap
entry comes from `workPaths`, so they follow.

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
and the work `content/work/de/` (`BLOG.dir` and `WORK.dir` follow `LOCALE`); nothing else needs to change. Every
entry in `site.ts`, `home.ts`, `pages.ts`, `work.ts` and `blog.ts` exists in both languages, and every part ships both
label sets. Post and project slugs are content: the German posts and projects have German slugs.

Routes stay English in both languages (`/work`, `/services`, `/about`, `/contact`, `/blog`, `/imprint`, `/privacy`,
`/terms`). For German paths, rename the route folders under `src/app/` (for example `imprint`
to `impressum`), then update the hrefs in `NAV`, `LEGAL`, `FOOTER_COLUMNS` and `CTA`, the links in `home.ts` and
`pages.ts`, the `PAGES` list in `src/app/sitemap.ts`, the `/privacy` lookup in `src/content/contact.ts`, and the
links in `src/app/_page-404-error/content.ts`. `pnpm test` fails until the links and the sitemap agree. To move the
blog or the work, see "Moving the blog" and "Moving the work".

## The feeds

`src/app/feed.xml/route.ts` (RSS 2.0) and `src/app/atom.xml/route.ts` (Atom) list the newest 20 visible posts with
their title, date and description (posts only, never a project); readers follow the link to read the post. They are written at build time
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

`NewsletterCta` (`src/components/blog-newsletter-cta`) sits beside every post on wide screens. Its form posts to the
server action `src/app/newsletter-action.ts`, which checks the address and calls `subscribe(email)` from
`src/content/subscribe.ts`. **Replace `subscribe()`** with a call to your provider; as shipped it only logs in
development and refuses in production (so the form answers "did not work" instead of a false "subscribed"). Double
opt-in (the confirmation email) is the provider's job: switch it on there, and change the part's `subscribed` label
to "check your inbox" through the `labels` prop. To drop the newsletter, remove `NewsletterCta` from
`src/components/blog/post-page.tsx`, and delete `newsletter-action.ts` and `subscribe.ts`.

## Adding a page

1. A route folder under `src/app/`, e.g. `src/app/careers/page.tsx`. The page renders `<main id="main" tabIndex={-1}>`
   (the skip link's target) with exactly one `h1`; the layout brings the header and footer.
2. `export const metadata = blogMetadata({ path, title, description })` (from `src/content/blog.ts`), in both
   languages' text; the layout adds `| <company>` to the title.
3. A `NAV` entry in `src/content/site.ts`, in both languages, if it belongs in the navigation.
4. Its path in `PAGES` in `src/app/sitemap.ts`. `src/app/pages.test.tsx` fails when a `NAV`, `CTA`, `LEGAL` or footer
   link, or a link on a page, points at a route the sitemap does not list.
5. Its text in both languages, next to the other content in `src/content/` (`pages.ts` holds the other pages').
6. Its route in the `route modules` list of `src/app/pages.test.tsx`, which renders every route inside the
   consent provider, as the layout does, and checks its links as step 4 says.

A page of your own that arranges parts is this route file alone: its default export renders `main` with the parts,
their text from `src/content/`, and nothing else of yours (no view component, no helper; see "Growing with the kit").

## Removing a page

Say the site needs no services page and `/services` should go:

1. Delete the route folder (`src/app/services`) and, for a derived page, its view (`src/components/services-page.tsx`)
   and its entry in `src/content/pages.ts`.
2. Remove its `NAV`, `CTA` and `FOOTER_COLUMNS` entries in `src/content/site.ts`, in both languages, and the links to
   it in `src/content/home.ts` and `pages.ts`.
3. Remove its path from `PAGES` in `src/app/sitemap.ts`.
4. For a page that is a part (`/contact`), also delete its part folder (`src/app/_page-contact`) and the files that
   import it (`src/content/contact.ts`). A section no page uses any more may stay or go with its folder.
5. Run `pnpm test && pnpm lint`: `src/app/pages.test.tsx` fails until the navigation, the links on the pages and the
   sitemap agree, and the type check fails while anything still imports a deleted file. Remove the page from the
   test's lists too.

The blog is not removed this way: every page's metadata comes from `blogMetadata` in `src/content/blog.ts`, the
layout names the feeds, and the tests check the posts and the feeds. It stays; leave it out of `NAV` if it should not
be in the navigation yet.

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
| `src/components/section-hero` | `section-hero` | 3.0.0 |
| `src/components/section-logo-cloud` | `section-logo-cloud` | 3.0.0 |
| `src/components/section-features` | `section-features` | 3.0.0 |
| `src/components/section-stats` | `section-stats` | 3.0.0 |
| `src/components/section-testimonials` | `section-testimonials` | 3.0.0 |
| `src/components/section-faq` | `section-faq` | 3.0.1 |
| `src/components/section-cta` | `section-cta` | 3.0.0 |
| `src/utils/blog-content` | `blog-content` | 2.1.0 |
| `src/utils/blog-rss-sitemap` | `blog-rss-sitemap` | 1.0.0 |
| `src/components/blog-card` | `blog-card` | 2.1.0 |
| `src/components/blog-newsletter-cta` | `blog-newsletter-cta` | 2.0.0 |
| `src/components/blog-share-buttons` | `blog-share-buttons` | 3.0.0 |
| `src/app/_page-contact` | `page-contact` | 2.1.0 |
| `src/app/_page-legal-imprint` | `page-legal-imprint` | 2.0.0 |
| `src/app/_page-legal-privacy` | `page-legal-privacy` | 2.0.0 |
| `src/app/_page-legal-terms` | `page-legal-terms` | 2.0.0 |
| `src/app/_page-404-error` | `page-404-error` | 2.0.0 |

**The owner's files inside parts.** A few files in part folders are yours to replace there:

- the legal pages' and the not-found page's text: `src/app/_page-legal-imprint/content.ts`,
  `src/app/_page-legal-privacy/content.ts`, `src/app/_page-legal-terms/content.ts`,
  `src/app/_page-404-error/content.ts`;
- where contact messages go and whether the form asks for a phone number: `src/app/_page-contact/deliver.ts` and
  `src/app/_page-contact/form-config.ts`.

To change a part's behaviour, change it through its props (its `layout` among them: a part's `README.md` lists its
layouts, where it has any), labels and content from your own code first. If that is not enough, the change belongs in
the template: change it there, then install it again into its folder, e.g.
`npx @trinity369/use blog-card --dir src/components/blog-card`. An install overwrites the folder's files, so **save the
owner's files above first** and put them back after. Folders starting with `_` are private to Next: they hold views, and
the short route files (`src/app/contact/page.tsx`, `src/app/imprint/page.tsx`, `not-found.tsx`, `error.tsx`, …) render
them with `LOCALE`.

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
  folder, not a private one, since every service is a page of its own. This site's `/services` is one page of its own
  ("The pages"): to have a page per service instead, remove it first as "Removing a page" says, then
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
     `children` alone. Move `page.tsx`, `error.tsx` and the route folders (`work`, `services`, `about`, `contact`,
     `blog`, `imprint`, `privacy`, `terms`, your own and a page installed into its route) into `src/app/(site)/`; the
     dashboard (`admin`), the feeds, `sitemap.ts`, `robots.ts`, `newsletter-action.ts`, `not-found.tsx` and the `_`
     folders stay where they are. Imports follow the moved files: in a moved file, `./_page-…` and `../_page-…` become
     `@/app/_page-…`; elsewhere (`src/app/pages.test.tsx`, `sitemap.ts`, `src/content/site.ts`), a moved file's or
     folder's `./<name>…` and `@/app/<name>…` become `./(site)/<name>…` and `@/app/(site)/<name>…`; `pnpm typecheck`
     names any that is left. `src/app/not-found.tsx` draws its view inside the site's frame (`import SiteLayout from
     './(site)/layout';`, `<SiteLayout><NotFoundPage locale={LOCALE} /></SiteLayout>`), so a wrong address keeps the
     header and footer. From then on a new page's route folder goes in `src/app/(site)/` (a template's too:
     `--dir 'src/app/(site)/<folder>'`), and what this file says of the header, footer and banner in
     `src/app/layout.tsx` holds for `src/app/(site)/layout.tsx`.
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
one first-party cookie, `site_consent`; the footer's "Cookie settings" button opens the choice again. The map on the
contact page and the share links under a post are plain links: nothing is loaded from a network until a visitor
clicks one. To show the map itself on a page, install `section-location` (see "Growing with the kit") and pass it
`Gate={ConsentGate}`: the map loads only once the visitor allows `media`.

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
their counsel; nothing in these files is legal advice, and a coding agent must not write it. The contact form and a
newsletter usually need their own paragraphs in the privacy notice (what is stored, where it goes, for how long).

While the site's URL is `https://example.com` (the sample), nothing complains about placeholders. Once it is your
domain (`SITE.url`, or `SITE_URL` as the build reads it):

- `pnpm build` refuses to render a legal page whose text in `LOCALE` still holds a `[[…]]`
  (`src/content/legal-guard.ts`, called by the three legal route files), so an unfinished imprint never goes live.
- `src/content/claims.test.ts` fails and names every legal `content.ts` that still holds one. It reads both
  languages: a site in one language also replaces the other language's placeholders (with its own text or a copy).

## Before going live

1. `SITE_URL` (or `SITE.url`) is your domain, and the facts in `src/content/site.ts` are yours.
2. The legal text is written by you or your counsel (see "Legal text"); the build and the tests stop you until every
   placeholder is gone.
3. `deliver()` in `src/app/_page-contact/deliver.ts` sends messages somewhere you read.
4. `subscribe()` in `src/content/subscribe.ts` calls your newsletter provider, or the signup is removed.
5. `FORBIDDEN` in `site.ts` lists what must never appear (an old address, a promise you cannot keep).
6. `CONSENT_CATEGORIES` names every kind of use the site has, and every embed sits inside `ConsentGate`.
7. With the German switch: the sample names in the parts' German text (the legal pages) and in the German page text
   (`pages.ts`) are the German sample company's (Beispielwerk GmbH), while `site.ts` names
   Samplework Inc. in both languages. Replace them all with your own facts.

## What each guard test protects

| Test | Protects |
|---|---|
| `src/app/pages.test.tsx` | every page view (home, services, about, contact, the work, a discipline, a project) renders `main#main` with one `h1` in both languages; the home page shows the newest projects; the contact page shows the email and phone from `site.ts`; every in-page link has its target and every link to another page points at a listed route; every linked route but the feeds is in the sitemap; the footer links both feeds; the route modules render `main#main` with one `h1` |
| `src/content/work.test.ts` | both languages' projects name known disciplines and people and have a cover file; `moreWork` puts the same discipline first, newest first; every project link is under `/work/`; the feeds hold posts only; the sitemap lists every project and post once and no draft; a `client:`, `year:` or `url:` setting stops the build; its last block checks the sample projects (delete it with them) |
| `src/content/blog.test.ts` | both languages' posts load and render (headings, image, code block); drafts stay out of the posts and the sitemap; both feeds parse and list exactly the visible posts; `subscribe()` refuses in production until replaced. Its counts and the render checks describe the sample posts: change them when you replace those |
| `src/components/blog/post-page.test.tsx` | a post in another language marks only its own text with its `lang`; a post's `source` is linked under its dates; the pager and the author box stay off as shipped and draw when switched on; the canonical URL follows `source` only when the post asks for it, and every post's head names the feeds |
| `src/content/claims.test.ts` | no source file, post or project states a `FORBIDDEN` phrase, however it is wrapped; no legal placeholder is left once the site has its own domain |
| `src/content/legal-guard.test.ts` | the build-time guard: legal placeholders render on the sample domain only |
| `src/design-system/tokens-only.test.ts` | the classes in every file under `src/` but the generated design files, the tests and the copy (`src/content/`, a part's `content.ts` and `labels`): no palette, white or black colour class, no radius from Tailwind's scale, no `font-sans` or `font-serif`, no radius, font or variable in brackets but a token (a step of `--oc-radius`, a weight or a contract font, an `--oc-*` variable); design-sync's guards report nothing |
| `pnpm design:check`, `pnpm design:guards` | the generated design files match the export (before the first export there is nothing to check); no colour literal, unknown wrapper class or hand-written vendor prefix under `src/`, and no wrapper over the design's component classes without an `approved` list in `design-sync.config.json` |
| `pnpm typecheck` | the whole site, parts included, type-checks strictly |
