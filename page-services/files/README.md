# Services Page

Your services from one list: an overview with a card per service, and a page per service with breadcrumbs, the
lead and body, the details as disclosures, what the service offers, a call to action and links to the previous and
the next service. It installs as a route folder at `app/page-services` (served at `/page-services`, each service at
`/page-services/<id>`); every service page is built into static HTML at `next build`, and any other id answers 404.

## Usage

1. Edit `content.ts`: `CONTENT` holds the overview's title and intro, the services and the call to action, in
   English and German; `META` the overview's title and description; `SITE_URL` your site's absolute URL.
2. Pick the language: `LOCALE` in `content.ts` is `'en'` (the default) or `'de'` (the German set). Set `lang` on
   `<html>` in your root layout to match.
3. **Another URL.** Rename the folder (e.g. to `app/leistungen`) and set `SERVICES_BASE` to match (`/leistungen`).

A service:

```ts
{
  id: 'consulting',            // the URL segment: lowercase letters and digits, joined by single hyphens
  title: 'Consulting',
  summary: 'Advice on one question …',   // the card's text and the page's description
  lead: 'When a decision is hard …',     // the page's first paragraph, drawn larger
  body: ['A paragraph.', 'Another one.'],
  details: [{ title: 'How a review runs', body: ['A paragraph.'] }], // optional: one disclosure each
  offers: { title: 'What consulting covers', items: ['A call', 'A review'] }, // optional
  image: { src: '/services/consulting.jpg', alt: 'Two people at a table', width: 1200, height: 630 }, // optional
}
```

The list's order is the order of the overview's cards and of the previous and next links. Keep an `id` when you
translate the title, so links to it keep working. A bad or repeated `id` stops the build, naming it
(`services: Consulting is not an id (a-z, 0-9 and single hyphens)`, `services: consulting appears twice`). Texts are
plain strings: no inline markup.

The page bodies are `ServicesPage({ locale, content? })` in `services-page.tsx` and `ServicePage({ locale, id,
content? })` in `service-page.tsx`; `page.tsx` and `[service]/page.tsx` render them with `LOCALE`. A site that keeps
its locale or its content elsewhere renders them itself:

```tsx
import { ServicePage } from '@/app/page-services/service-page';

export default async function Service({ params }: { params: Promise<{ service: string }> }) {
  const { service } = await params;
  return <ServicePage locale="de" id={service} />;
}
```

`@/` is your project's own import alias (the project root, or `src/`); adjust the path to where the files landed.

## The helpers

`services.ts` gives the header and the sitemap the same list:

```ts
import { CONTENT, LOCALE, SERVICES_BASE, SITE_URL } from '@/app/page-services/content';
import { servicePaths, servicesNav } from '@/app/page-services/services';

const { services } = CONTENT[LOCALE];

// site-header: a "Services" item whose sub-menu lists the overview, then every service
const nav = [
  { href: '/', label: 'Home' },
  servicesNav(services, SERVICES_BASE, 'Services', { overview: 'All services' }),
];

// app/sitemap.ts: the overview and every service page
export default function sitemap() {
  return servicePaths(services, SERVICES_BASE).map((path) => ({ url: new URL(path, SITE_URL).href }));
}
```

| Function | |
|---|---|
| `servicesNav(services, base, label, { overview? })` | a `NavItem` `{ href: base, label, children }`: the overview first when `overview` names it, then `{ href: base/<id>, label: title }` per service |
| `servicePaths(services, base)` | `[base, base/<id>, …]` |
| `serviceNeighbours(services, id)` | `{ previous?, next? }` in list order: none before the first, none after the last |
| `assertServices(services)` | throws for a bad or repeated id (`[service]/page.tsx` calls it at build) |

## What is inside

| File | |
|---|---|
| `page.tsx` | the overview route: `metadata = META[LOCALE]` and the page |
| `[service]/page.tsx` | a service's route: `generateStaticParams` over the services, `dynamicParams = false`, `generateMetadata` (the title, the summary as description, the canonical URL) and the page |
| `services-page.tsx` | `ServicesPage`: the overview |
| `service-page.tsx` | `ServicePage`: one service |
| `services.ts` | the types (`Service`, `ServiceDetail`, `ServiceOffers`) and the helpers |
| `content.ts` | `LOCALE`, `SITE_URL`, `SERVICES_BASE`, `META`, `CONTENT` |
| `labels.ts`, `labels.de.ts` | the page's own labels |
| `site-types.ts` | the kit's shared types this page uses (`LinkItem`, `NavItem`, `ImageRef`) |
| `_parts/breadcrumbs` | `component-breadcrumbs` 2.0.0: the trail and its `BreadcrumbList` data |
| `_parts/accordion` | `component-accordion` 2.0.0: the details |
| `_sections/cta` | `section-cta` 3.0.0: the call to action |

Each part folder has its own README. The folders start with an underscore, so Next never serves them as routes.

## Brand

The page's own markup reads these design tokens (CSS custom properties of the Open Context token contract, version
1); each part reads its own (see its README). Unset, each falls back to the neutral value in brackets.

| Token | Used for | Without a design system |
|---|---|---|
| `--oc-ink` | the titles, the lead, the cards' text, the pager's titles | `oklch(20.5% 0 none)` |
| `--oc-ink-body` | the intro, the summaries, the body, the offers | `oklch(37.1% 0 none)` |
| `--oc-ink-muted` | the pager's "Previous" and "Next" | `oklch(43.9% 0 none)` |
| `--oc-surface` | the cards' ground | `#fff` |
| `--oc-line` | the cards' and the pager's borders | `oklch(92.2% 0 none)` |
| `--oc-focus` | the focus ring | `oklch(20.5% 0 none)` |
| `--oc-radius` | the cards, the picture, the pager's links (2 ×) | `0.25rem` |
| `--oc-font-heading` | the titles, the offers' title, the pager's titles | the page's font |

To set them from a claude.ai design system, use the `design-tokens` template and the `design-system-seed` skill;
by hand, declare them once in your global stylesheet, e.g. `:root { --oc-brand: #0b5cad; --oc-on-brand: #fff; }`.

## Labels

The page's own (`labels.ts`, German in `labels.de.ts`), picked by `locale`:

| Key | English | German |
|---|---|---|
| `home` | Home | Startseite |
| `pager` | More services | Weitere Leistungen |
| `previous` | Previous | Zurück |
| `next` | Next | Weiter |

The trail's labels come from `_parts/breadcrumbs`, picked by the same `locale`.

## Keyboard and screen readers

- One `main` landmark (`id="main"`, the target of a skip link) with exactly one `h1` on each page: the overview's
  title, or the service's.
- The overview's cards are a list; each card is one link, named by its title and summary, the title an `h2`. The
  card's picture is decoration there (`alt=""`): the service's page shows it with its own description.
- The breadcrumbs are a navigation landmark ("Breadcrumb"); the service is the current item.
- Each detail is a native disclosure (`details`/`summary`): Enter or Space opens and closes it, with no JavaScript.
  Its id is `detail-<n>`, so `#detail-2` links to the second one.
- The offers are a region named by their `h2`.
- The previous and the next service are a navigation landmark ("More services"), drawn only when there is one; each
  link reads its label and the title ("Previous Planning").

## Client islands

None: every file is a server component.

## Notes

- Ids are URL segments and stay as written in every language (the German sample keeps the English ones).
- To serve the services at the root (`/consulting`), keep the folder and add redirects in `next.config` from the root
  paths to `/page-services/<id>`, or move the files into your own route folders: a template at the app root would
  overwrite your files.
- Every colour is a design token (Brand), with every margin and box set on the element, so it looks the same with or
  without Tailwind's preflight. A word wider than the screen breaks instead of running off it.
- The sample picture is an inline SVG, so nothing loads from another host. Pictures render as plain `img` elements.
