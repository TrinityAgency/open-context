import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { cleanup, render, screen, within } from '@testing-library/react';
import type { ReactElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { NotFoundView } from '@/components/NotFoundView';
import { SiteFrame } from '@/components/SiteFrame';
import { SiteHeader } from '@/components/SiteHeader';
import { HOTEL, labelsFor, lodgingType, roomsFor } from '@/content/hotel';
import { LANGUAGES, localePath } from '@/content/locale';
import { CONTACT, pagePaths, ROUTES, text } from '@/content/site';
import { bookingHref, staySearchProps } from '@/modules/hotel-context';
import { CONSENT_LABELS, ConsentProvider } from '@/modules/site-cookie-consent';
import Accessibility from './[lang]/accessibility/page';
import Contact from './[lang]/contact/page';
import Faq from './[lang]/faq/page';
import Gallery from './[lang]/gallery/page';
import GettingHere from './[lang]/getting-here/page';
import HouseRules from './[lang]/house-rules/page';
import Imprint from './[lang]/imprint/page';
import Home from './[lang]/page';
import Privacy from './[lang]/privacy/page';
import Room, { generateStaticParams as roomParams } from './[lang]/rooms/[room]/page';
import Rooms from './[lang]/rooms/page';
import sitemap from './sitemap';

afterEach(cleanup);

/** A page inside the frame, as src/app/[lang]/layout.tsx draws it: the consent provider, header, footer, call button. */
const renderInFrame = (lang: string, page: ReactElement) => render(<SiteFrame lang={lang}>{page}</SiteFrame>);

/** The route modules, each rendered as Next renders it for one language: every page, and every room's. */
const routes = async (lang: string): Promise<[string, ReactElement][]> => {
  const params = Promise.resolve({ lang });
  const rooms = await Promise.all(
    roomParams({ params: { lang } }).map(async ({ room }): Promise<[string, ReactElement]> => [
      `${ROUTES.rooms}/${room}`,
      await Room({ params: Promise.resolve({ lang, room }) }),
    ]),
  );
  return [
    [ROUTES.home, await Home({ params })],
    [ROUTES.rooms, await Rooms({ params })],
    ...rooms,
    [ROUTES.gettingHere, await GettingHere({ params })],
    [ROUTES.gallery, await Gallery({ params })],
    [ROUTES.faq, await Faq({ params })],
    [ROUTES.houseRules, await HouseRules({ params })],
    [ROUTES.contact, await Contact({ params })],
    [ROUTES.imprint, await Imprint({ params })],
    [ROUTES.privacy, await Privacy({ params })],
    [ROUTES.accessibility, await Accessibility({ params })],
  ];
};

/** A link to a file in public/ (a gallery picture opens its file): no page, but the file must be there. */
const isFile = (route: string) => /\.[a-z0-9]+$/i.test(route) && existsSync(join(__dirname, '..', '..', 'public', route));

/** A link's route: its path without query and hash; null for a link that leaves the site or stays on the page. */
const routeOf = (href: string) => (href.startsWith('/') ? href.split(/[?#]/)[0] || '/' : null);

/** The JSON-LD objects a rendered page carries. */
const jsonLd = (root: HTMLElement) =>
  [...root.querySelectorAll('script[type="application/ld+json"]')].flatMap((s) => {
    const data: unknown = JSON.parse(s.textContent ?? 'null');
    return Array.isArray(data) ? data : [data];
  }) as Record<string, unknown>[];

/** Elements that carry `lang`: none but the switcher's language names, which are in their own language (R67). */
const ownLang = (root: HTMLElement) => [...root.querySelectorAll('[lang]')].filter((el) => !el.closest('a[hreflang]') && !el.closest('[data-languages]'));

for (const lang of LANGUAGES) {
  describe(`frame (${lang})`, () => {
    it('starts with the skip link to #main, then the navigation, every link below the language', () => {
      renderInFrame(lang, <main id="main" />);
      const l = labelsFor(lang);
      const first = screen.getAllByRole('link')[0];
      expect(first).toHaveAttribute('href', '#main');
      expect(first?.textContent).toBe(l.header.skip);
      const nav = screen.getAllByRole('navigation', { name: l.header.nav })[0] as HTMLElement;
      const hrefs = within(nav).getAllByRole('link').map((a) => a.getAttribute('href') ?? '');
      expect(hrefs.filter((href) => !href.startsWith(`/${lang}/`))).toEqual([]);
    });

    it('links every other language with hreflang and lang, the current one marked; with one language, no switcher', () => {
      const { container } = renderInFrame(lang, <main id="main" />);
      const links = [...container.querySelectorAll('header a[hreflang]')];
      if (LANGUAGES.length < 2) {
        expect(links).toHaveLength(0);
        return;
      }
      const tags = [...new Set(links.map((a) => a.getAttribute('hreflang')))];
      expect(tags.sort()).toEqual([...LANGUAGES].sort());
      for (const a of links) expect(a.getAttribute('lang')).toBe(a.getAttribute('hreflang'));
      const current = links.filter((a) => a.getAttribute('aria-current') === 'page').map((a) => a.getAttribute('hreflang'));
      expect([...new Set(current)]).toEqual([lang]);
    });

    it('the footer names the address, the legal pages with accessibility, and the cookie settings', () => {
      renderInFrame(lang, <main id="main" />);
      const l = labelsFor(lang);
      const footer = screen.getByRole('contentinfo');
      for (const label of [l.site.legal.imprint, l.site.legal.privacy, l.site.legal.accessibility]) {
        expect(within(footer).getAllByRole('link', { name: label })[0]?.getAttribute('href')).toMatch(new RegExp(`^/${lang}/`));
      }
      expect(within(footer).getByRole('button', { name: l.footer.cookieSettings })).toBeInTheDocument();
      expect(footer.textContent).toContain(CONTACT.address.street);
    });

    it('draws the consent banner in this language', () => {
      renderInFrame(lang, <main id="main" />);
      expect(screen.getAllByText(text(lang).consent[0]?.label ?? '').length).toBeGreaterThan(0);
    });
  });

  describe(`routes (${lang})`, () => {
    it('every route renders one main#main with one h1, and nothing in it carries lang', async () => {
      for (const [name, page] of await routes(lang)) {
        const { container } = renderInFrame(lang, page);
        expect(container.querySelectorAll('main#main'), name).toHaveLength(1);
        expect(screen.getAllByRole('heading', { level: 1 }), name).toHaveLength(1);
        expect(ownLang(container).map((el) => el.tagName), name).toEqual([]);
        cleanup();
      }
    });

    it('every link on every page leads to a page of this language the sitemap lists, or a file in public/', async () => {
      const listed = new Set(sitemap().map((entry) => new URL(entry.url).pathname));
      const dead: string[] = [];
      for (const [name, page] of await routes(lang)) {
        const { container } = renderInFrame(lang, page);
        for (const a of container.querySelectorAll('a[href]')) {
          const route = routeOf(a.getAttribute('href') ?? '');
          if (route === null || isFile(route)) continue;
          const own = a.closest('a[hreflang]') ? a.getAttribute('hreflang') : lang;
          if (!listed.has(route) || !(route === `/${own}` || route.startsWith(`/${own}/`))) dead.push(`${name}: ${route}`);
        }
        cleanup();
      }
      expect([...new Set(dead)]).toEqual([]);
    });

    it('a room’s "Book this room" is its page on the hotel’s booking engine; without one, "Ask about this room"', async () => {
      const l = labelsFor(lang).rooms;
      for (const room of roomsFor(lang)) {
        renderInFrame(lang, await Room({ params: Promise.resolve({ lang, room: room.id }) }));
        const main = screen.getByRole('main');
        const engine = bookingHref(HOTEL, { room: room.id });
        if (engine) expect(within(main).getByRole('link', { name: l.book })).toHaveAttribute('href', engine);
        else expect(within(main).getByRole('link', { name: l.ask })).toHaveAttribute('href', localePath(lang, ROUTES.contact));
        cleanup();
      }
    });

    it('the house rules show the context’s check-in and check-out times', async () => {
      renderInFrame(lang, await HouseRules({ params: Promise.resolve({ lang }) }));
      const main = screen.getByRole('main');
      expect(main.textContent).toContain(HOTEL.policies.checkIn.from);
      expect(main.textContent).toContain(HOTEL.policies.checkOut.until);
    });

    it('the home page carries the house as its lodging type for search engines, without a price', async () => {
      const { container } = renderInFrame(lang, await Home({ params: Promise.resolve({ lang }) }));
      const data = jsonLd(container);
      expect(data.map((d) => d['@type'])).toEqual([lodgingType(HOTEL.hotel.kind)]);
      expect(JSON.stringify(data)).not.toMatch(/priceRange|"offers"|"price"/);
    });

    it('the home page’s stay search sends a guest to the hotel’s own booking engine; without a search mapping, none', async () => {
      const { container } = renderInFrame(lang, await Home({ params: Promise.resolve({ lang }) }));
      const leaving = [...container.querySelectorAll('main form')].map((form) => form.getAttribute('action') ?? '').filter((action) => /^https?:/.test(action));
      const stay = staySearchProps(HOTEL, lang);
      const action = stay ? new URL(stay.action) : null;
      expect(leaving).toEqual(action ? [`${action.origin}${action.pathname}`] : []);
    });

    it('the FAQ page carries every question as FAQPage data', async () => {
      const { container } = renderInFrame(lang, await Faq({ params: Promise.resolve({ lang }) }));
      const [data] = jsonLd(container);
      expect(data?.['@type']).toBe('FAQPage');
      expect((data?.mainEntity as unknown[]).length).toBe(HOTEL.faq.length);
    });
  });

  describe(`not-found view (${lang})`, () => {
    it('renders main#main with one h1 and a link to this language’s home page', () => {
      const { container } = renderInFrame(lang, <NotFoundView lang={lang} />);
      const main = container.querySelector('main#main') as HTMLElement;
      expect(main).not.toBeNull();
      const h1 = screen.getAllByRole('heading', { level: 1 });
      expect(h1.map((h) => h.textContent)).toEqual([labelsFor(lang).site.notFound.title]);
      expect(within(main).getByRole('link', { name: labelsFor(lang).site.nav.home })).toHaveAttribute('href', `/${lang}`);
      expect(ownLang(container)).toEqual([]);
    });
  });
}

describe('sitemap', () => {
  it('lists every page in every language, each with its alternates and x-default', () => {
    const entries = sitemap();
    const paths = entries.map((entry) => new URL(entry.url).pathname).sort();
    expect(paths).toEqual(LANGUAGES.flatMap((lang) => pagePaths().map((path) => localePath(lang, path))).sort());
    for (const entry of entries) {
      const languages = entry.alternates?.languages ?? {};
      expect(Object.keys(languages).sort(), entry.url).toEqual([...LANGUAGES, 'x-default'].sort());
    }
  });
});

describe('one language', () => {
  it('draws no switcher', () => {
    const { container } = render(
      <ConsentProvider categories={[]} labels={CONSENT_LABELS}>
        <SiteHeader lang="en" identity={{ name: 'Sample Bay Hotel' }} nav={[]} languages={[{ tag: 'en', label: 'English' }]} />
      </ConsentProvider>,
    );
    expect(container.querySelectorAll('a[hreflang]')).toHaveLength(0);
    expect(container.querySelector('[data-languages]')).toBeNull();
  });
});
