import type { Metadata } from 'next';
import { assertLegalTextReady } from '@/content/legal-guard';
import { labelsFor } from '@/content/hotel';
import { localePath } from '@/content/locale';
import { legalTextFor, metadataFor, ROUTES } from '@/content/site';
import { PrivacyDocument } from '../../_page-legal-privacy/legal-document';
import { hasPlaceholders } from '../../_page-legal-privacy/placeholders';

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  return metadataFor(lang, ROUTES.privacy, legalTextFor(lang).privacy.meta);
}

// The privacy policy's text and placeholders: src/content/legal.ts, in every language. On the site's own URL a
// placeholder left stops the build.
export default async function Privacy({ params }: Props) {
  const { lang } = await params;
  const { content } = legalTextFor(lang).privacy;
  assertLegalTextReady(localePath(lang, ROUTES.privacy), hasPlaceholders(content));
  return (
    <main id="main" tabIndex={-1} className="outline-none">
      <PrivacyDocument content={content} labels={labelsFor(lang).privacy} locale={lang} />
    </main>
  );
}
