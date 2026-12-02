import type { Metadata } from 'next';
import { assertLegalTextReady } from '@/content/legal-guard';
import { labelsFor } from '@/content/hotel';
import { localePath } from '@/content/locale';
import { imprintFor, legalTextFor, metadataFor, ROUTES } from '@/content/site';
import { ImprintDocument } from '../../_page-legal-imprint/legal-document';
import { hasPlaceholders } from '../../_page-legal-imprint/placeholders';

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  return metadataFor(lang, ROUTES.imprint, legalTextFor(lang).imprint.meta);
}

// The imprint's text and placeholders: src/content/legal.ts, in every language; the registration number the context
// states is its provider's last line. On the site's own URL a placeholder left stops the build.
export default async function Imprint({ params }: Props) {
  const { lang } = await params;
  const content = imprintFor(lang);
  assertLegalTextReady(localePath(lang, ROUTES.imprint), hasPlaceholders(content));
  return (
    <main id="main" tabIndex={-1} className="outline-none">
      <ImprintDocument content={content} labels={labelsFor(lang).imprint} />
    </main>
  );
}
