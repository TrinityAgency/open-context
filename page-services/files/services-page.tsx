import Link from 'next/link';
import { CONTENT, SERVICES_BASE, type ServicesContent } from './content';

export type ServicesPageProps = {
  locale: 'en' | 'de';
  /** The title, intro and services. Default: CONTENT[locale]. */
  content?: ServicesContent;
};

// The card context row (surface, line, radius × 2); the whole card is the link to the service's page.
const CARD =
  'group box-border flex h-full min-w-0 flex-col overflow-hidden rounded-[calc(var(--oc-radius,0.25rem)*2)] border border-solid border-[var(--oc-line,oklch(92.2%_0_none))] bg-[var(--oc-surface,#fff)] text-[var(--oc-ink,oklch(20.5%_0_none))] no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--oc-focus,oklch(20.5%_0_none))]';

/**
 * The services' overview: the title as the page's `h1`, the intro, and a card per service (its picture, its title
 * as an `h2` and its summary) linking to its page; one column, two from `sm`, three from `lg`. Server component;
 * `page.tsx` renders it with `LOCALE`.
 */
export function ServicesPage({ locale, content = CONTENT[locale] }: ServicesPageProps) {
  return (
    <main
      id="main"
      tabIndex={-1}
      className="mx-auto box-border w-full max-w-6xl px-4 py-12 text-[var(--oc-ink,oklch(20.5%_0_none))] outline-none wrap-break-word sm:px-6"
    >
      <h1 className="m-0 text-4xl font-bold leading-tight font-[family-name:var(--oc-font-heading)]">{content.title}</h1>
      {content.intro ? (
        <p className="m-0 mt-4 max-w-2xl text-lg leading-relaxed text-[var(--oc-ink-body,oklch(37.1%_0_none))]">{content.intro}</p>
      ) : null}
      <ul className="m-0 mt-10 grid list-none grid-cols-1 gap-6 p-0 sm:grid-cols-2 lg:grid-cols-3">
        {content.services.map((service) => (
          <li key={service.id} className="m-0 min-w-0 p-0">
            <Link href={`${SERVICES_BASE}/${service.id}`} className={CARD}>
              {service.image ? (
                // The service's picture again, as decoration: the title names the link.
                <img
                  src={service.image.src}
                  alt=""
                  width={service.image.width}
                  height={service.image.height}
                  className="m-0 block aspect-[40/21] h-auto w-full object-cover"
                />
              ) : null}
              <div className="box-border flex min-w-0 flex-1 flex-col gap-2 p-5">
                <h2 className="m-0 text-xl font-semibold leading-snug font-[family-name:var(--oc-font-heading)] group-hover:underline">
                  {service.title}
                </h2>
                <p className="m-0 text-base leading-relaxed text-[var(--oc-ink-body,oklch(37.1%_0_none))]">{service.summary}</p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
