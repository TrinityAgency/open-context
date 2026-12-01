import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Accordion } from './_parts/accordion/accordion';
import { Breadcrumbs } from './_parts/breadcrumbs/breadcrumbs';
import { BREADCRUMBS_LABELS } from './_parts/breadcrumbs/labels';
import { BREADCRUMBS_LABELS_DE } from './_parts/breadcrumbs/labels.de';
import { CtaSection } from './_sections/cta/cta-section';
import { CONTENT, SERVICES_BASE, SITE_URL, type ServicesContent } from './content';
import { SERVICES_LABELS } from './labels';
import { SERVICES_LABELS_DE } from './labels.de';
import { serviceNeighbours } from './services';

export type ServicePageProps = {
  locale: 'en' | 'de';
  /** The service's id: its URL segment. An unknown id calls notFound(). */
  id: string;
  /** The title, services and call to action. Default: CONTENT[locale]. */
  content?: ServicesContent;
};

const LABELS = {
  en: { page: SERVICES_LABELS, trail: BREADCRUMBS_LABELS },
  de: { page: SERVICES_LABELS_DE, trail: BREADCRUMBS_LABELS_DE },
};
const WRAP = 'mx-auto box-border w-full max-w-6xl px-4 sm:px-6';
const BODY = 'm-0 mt-4 max-w-2xl text-base leading-relaxed text-[var(--oc-ink-body,oklch(37.1%_0_none))]';
const PAGER_LINK =
  'box-border flex min-w-0 flex-col gap-1 rounded-[calc(var(--oc-radius,0.25rem)*2)] border border-solid border-[var(--oc-line,oklch(92.2%_0_none))] p-4 text-[var(--oc-ink,oklch(20.5%_0_none))] no-underline hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--oc-focus,oklch(20.5%_0_none))]';
const PAGER_LABEL = 'text-xs font-semibold uppercase tracking-wide text-[var(--oc-ink-muted,oklch(43.9%_0_none))]';
const PAGER_TITLE = 'text-base font-semibold leading-snug font-[family-name:var(--oc-font-heading)]';

/**
 * One service: breadcrumbs (Home, the overview, the service) with their BreadcrumbList data, the title as the page's
 * `h1`, the lead, the picture, the body, the details as disclosures, the offers as a titled list, the call to action,
 * then the previous and the next service in list order (none before the first, none after the last). Server
 * component; `[service]/page.tsx` renders it with `LOCALE`.
 */
export function ServicePage({ locale, id, content = CONTENT[locale] }: ServicePageProps) {
  const service = content.services.find((candidate) => candidate.id === id);
  if (!service) notFound();
  const l = LABELS[locale];
  const { previous, next } = serviceNeighbours(content.services, service.id);
  const trail = [
    { href: '/', label: l.page.home },
    { href: SERVICES_BASE, label: content.title },
    { href: `${SERVICES_BASE}/${service.id}`, label: service.title },
  ];

  return (
    <main id="main" tabIndex={-1} className="text-[var(--oc-ink,oklch(20.5%_0_none))] outline-none wrap-break-word">
      <div className={`${WRAP} pt-10 pb-16`}>
        <Breadcrumbs items={trail} baseUrl={SITE_URL} labels={l.trail} LinkComponent={Link} />
        <h1 className="m-0 mt-8 text-4xl font-bold leading-tight font-[family-name:var(--oc-font-heading)]">{service.title}</h1>
        <p className="m-0 mt-4 max-w-2xl text-xl leading-relaxed text-[var(--oc-ink,oklch(20.5%_0_none))]">{service.lead}</p>
        {service.image ? (
          // A plain img: the service's picture, sized by its content.
          <img
            src={service.image.src}
            alt={service.image.alt}
            width={service.image.width}
            height={service.image.height}
            className="m-0 mt-8 block h-auto w-full max-w-3xl rounded-[calc(var(--oc-radius,0.25rem)*2)]"
          />
        ) : null}
        {service.body.map((paragraph, i) => (
          <p key={i} className={BODY}>
            {paragraph}
          </p>
        ))}
        {service.details?.length ? (
          <Accordion
            className="mt-10 max-w-2xl"
            items={service.details.map((detail, n) => ({
              id: `detail-${n + 1}`,
              title: detail.title,
              content: detail.body.map((paragraph, i) => (
                <p key={i} className={i ? 'm-0 mt-3 leading-relaxed' : 'm-0 leading-relaxed'}>
                  {paragraph}
                </p>
              )),
            }))}
          />
        ) : null}
        {service.offers ? (
          <section aria-labelledby="service-page-offers" className="mt-12 max-w-2xl">
            <h2 id="service-page-offers" className="m-0 text-2xl font-bold font-[family-name:var(--oc-font-heading)]">
              {service.offers.title}
            </h2>
            <ul className="m-0 mt-4 list-disc p-0 pl-6 text-base leading-relaxed text-[var(--oc-ink-body,oklch(37.1%_0_none))]">
              {service.offers.items.map((item, i) => (
                <li key={i} className="m-0 mt-2 p-0 pl-1">
                  {item}
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>

      {content.cta ? <CtaSection content={content.cta} LinkComponent={Link} /> : null}

      {previous || next ? (
        <div className={`${WRAP} py-12`}>
          <nav aria-label={l.page.pager} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {previous ? (
              <Link href={`${SERVICES_BASE}/${previous.id}`} className={PAGER_LINK}>
                <span className={PAGER_LABEL}>{l.page.previous}</span>{' '}
                <span className={PAGER_TITLE}>{previous.title}</span>
              </Link>
            ) : null}
            {next ? (
              <Link href={`${SERVICES_BASE}/${next.id}`} className={`${PAGER_LINK} sm:col-start-2 sm:text-end`}>
                <span className={PAGER_LABEL}>{l.page.next}</span>{' '}
                <span className={PAGER_TITLE}>{next.title}</span>
              </Link>
            ) : null}
          </nav>
        </div>
      ) : null}
    </main>
  );
}
