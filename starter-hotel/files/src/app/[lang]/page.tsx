import type { Metadata } from 'next';
import { HomePage } from '@/components/hotel/HomePage';
import { lodgingFor, metadataFor, ROUTES, text } from '@/content/site';
import { JsonLd } from '@/utils/site-seo';

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  return metadataFor(lang, ROUTES.home, text(lang).home.meta);
}

// The home page, and the house as search engines read it (its lodging type, address, times, rooms; never a price).
export default async function Home({ params }: Props) {
  const { lang } = await params;
  return (
    <>
      <HomePage lang={lang} />
      <JsonLd data={lodgingFor(lang)} />
    </>
  );
}
