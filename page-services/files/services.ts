import type { ImageRef, NavItem } from './site-types';

/** One disclosure on a service's page: a title and its paragraphs. */
export type ServiceDetail = { title: string; body: string[] };
/** What the service offers, as a titled list. */
export type ServiceOffers = { title: string; items: string[] };
/**
 * One service: a card on the overview and a page at `<base>/<id>`. `id` is the URL segment (lowercase letters and
 * digits, joined by single hyphens); keep it when you translate the title, so links to it keep working.
 */
export type Service = {
  id: string;
  title: string;
  /** The card's text, and the page's description for search engines. */
  summary: string;
  /** The page's first paragraph, drawn larger. */
  lead: string;
  body: string[];
  details?: ServiceDetail[];
  offers?: ServiceOffers;
  image?: ImageRef;
};

const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Throws for an id that is not lowercase letters and digits joined by single hyphens, and for an id used twice. */
export function assertServices(services: Service[]): void {
  const seen = new Set<string>();
  for (const service of services) {
    if (!ID.test(service.id)) throw new Error(`services: ${service.id} is not an id (a-z, 0-9 and single hyphens)`);
    if (seen.has(service.id)) throw new Error(`services: ${service.id} appears twice`);
    seen.add(service.id);
  }
}

/** The services before and after `id` in list order: none before the first, none after the last, no wrap. */
export function serviceNeighbours(services: Service[], id: string): { previous?: Service; next?: Service } {
  const i = services.findIndex((service) => service.id === id);
  if (i < 0) return {};
  const previous = services[i - 1];
  const next = services[i + 1];
  return { ...(previous ? { previous } : {}), ...(next ? { next } : {}) };
}

/**
 * A `site-header` navigation item for the services: `{ href: base, label }`, whose children are the services' pages
 * in list order, after a link to the overview itself when `options.overview` names it.
 */
export function servicesNav(services: Service[], base: string, label: string, options: { overview?: string } = {}): NavItem {
  const overview = options.overview ? [{ href: base, label: options.overview }] : [];
  return { href: base, label, children: [...overview, ...services.map((service) => ({ href: `${base}/${service.id}`, label: service.title }))] };
}

/** The overview's path and every service page's, for a sitemap. */
export function servicePaths(services: Service[], base: string): string[] {
  return [base, ...services.map((service) => `${base}/${service.id}`)];
}
