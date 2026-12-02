import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ContactView } from '@/app/_page-contact/contact-view';
import { labelsFor } from '@/content/hotel';
import { LANGUAGES, localePath } from '@/content/locale';
import { CONTACT, metadataFor, ROUTES, text } from '@/content/site';

type Props = { params: Promise<{ lang: string }> };

// Rendered per request, so the form's time trap starts when the visitor opens the page, not at build time.
export const dynamic = 'force-dynamic';

// Drawn per request, so also for an address whose first segment is no language: that answers 404 (the layout says why).
async function languageOf(params: Props['params']): Promise<string> {
  const { lang } = await params;
  if (!LANGUAGES.includes(lang)) notFound();
  return lang;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const lang = await languageOf(params);
  return metadataFor(lang, ROUTES.contact, text(lang).contact.meta);
}

/** The time of this request. A server component renders once per request, so this is stable for the page. */
const requestTime = () => Date.now();

// The view and the form are a part (src/app/_page-contact); the facts come from the context (CONTACT in
// src/content/site.ts), the text from src/content/text.ts. Messages go to deliver() in
// src/app/_page-contact/deliver.ts: replace it before the site goes live.
export default async function Contact({ params }: Props) {
  const lang = await languageOf(params);
  const t = text(lang).contact;
  const l = labelsFor(lang);
  return (
    <ContactView
      content={{
        title: t.title,
        intro: t.intro,
        contact: CONTACT,
        privacy: { href: localePath(lang, ROUTES.privacy), label: l.site.legal.privacy },
      }}
      startedAt={requestTime()}
      labels={l.contact}
      LinkComponent={Link}
    />
  );
}
