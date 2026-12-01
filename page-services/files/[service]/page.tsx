import type { Metadata } from 'next';
import { CONTENT, LOCALE, SERVICES_BASE, SITE_URL } from '../content';
import { ServicePage } from '../service-page';
import { assertServices } from '../services';

type Props = { params: Promise<{ service: string }> };

// A page per service is built ahead; any other id answers 404.
export const dynamicParams = false;

// A bad or repeated id stops the build, naming it.
export function generateStaticParams() {
  const { services } = CONTENT[LOCALE];
  assertServices(services);
  return services.map((service) => ({ service: service.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { service: id } = await params;
  const service = CONTENT[LOCALE].services.find((candidate) => candidate.id === id);
  if (!service) return {};
  return {
    title: service.title,
    description: service.summary,
    alternates: { canonical: new URL(`${SERVICES_BASE}/${id}`, SITE_URL).href },
  };
}

export default async function Page({ params }: Props) {
  const { service } = await params;
  return <ServicePage locale={LOCALE} id={service} />;
}
