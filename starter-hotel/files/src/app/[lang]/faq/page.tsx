import type { Metadata } from 'next';
import { FaqPage } from '@/components/hotel/FaqPage';
import { faqFor } from '@/content/hotel';
import { metadataFor, ROUTES, text } from '@/content/site';
import { faqPageJsonLd, JsonLd } from '@/utils/site-seo';

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  return metadataFor(lang, ROUTES.faq, text(lang).faq.meta);
}

// Every question of the context, and the same as FAQPage data for search engines.
export default async function Page({ params }: Props) {
  const { lang } = await params;
  return (
    <>
      <FaqPage lang={lang} />
      <JsonLd data={faqPageJsonLd(faqFor(lang))} />
    </>
  );
}
