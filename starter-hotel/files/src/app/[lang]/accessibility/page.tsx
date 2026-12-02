import type { Metadata } from 'next';
import { assertLegalTextReady } from '@/content/legal-guard';
import { labelsFor } from '@/content/hotel';
import { localePath } from '@/content/locale';
import { legalTextFor, metadataFor, ROUTES } from '@/content/site';
import { AccessibilityDocument } from '../../_page-legal-accessibility/legal-document';
import { hasPlaceholders } from '../../_page-legal-accessibility/placeholders';

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  return metadataFor(lang, ROUTES.accessibility, legalTextFor(lang).accessibility.meta);
}

// The accessibility statement: the owner's word on how accessible the site is, after an assessment, never a test's.
// Its text and placeholders: src/content/legal.ts, in every language. On the site's own URL a placeholder left stops
// the build.
export default async function Accessibility({ params }: Props) {
  const { lang } = await params;
  const { content } = legalTextFor(lang).accessibility;
  assertLegalTextReady(localePath(lang, ROUTES.accessibility), hasPlaceholders(content));
  return (
    <main id="main" tabIndex={-1} className="outline-none">
      <AccessibilityDocument content={content} labels={labelsFor(lang).accessibility} locale={lang} />
    </main>
  );
}
