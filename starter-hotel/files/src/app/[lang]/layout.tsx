import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { SiteFrame } from '@/components/SiteFrame';
import { LANGUAGES } from '@/content/locale';
import { SITE, siteUrl, text } from '@/content/site';
import '../globals.css';

type Props = { children: ReactNode; params: Promise<{ lang: string }> };

// Every language the context lists is built ahead; any other first segment answers 404 (src/app/global-not-found.tsx).
export const dynamicParams = false;

export function generateStaticParams() {
  return LANGUAGES.map((lang) => ({ lang }));
}

/**
 * A page drawn per request (the contact page) is drawn for any first segment: Next holds `dynamicParams` to the pages
 * built ahead only. Such a page answers an unlisted language with 404 here; Next then shows its own bare not-found
 * page, since no layout is left to draw ours in (measured on Next 16.4 and 16.5).
 */
function languageOrNotFound(lang: string): string {
  if (!LANGUAGES.includes(lang)) notFound();
  return lang;
}

// The defaults in this language; every page sets its own title, description and language alternates.
export async function generateMetadata({ params }: Omit<Props, 'children'>): Promise<Metadata> {
  const lang = languageOrNotFound((await params).lang);
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: SITE.name, template: `%s | ${SITE.name}` },
    description: text(lang).tagline,
  };
}

// The root layout, one per language: `<html lang>` follows the address (/de/… is German). The page takes the design
// tokens: the surface, the ink and the body font (globals.css gives the page Tailwind's sans stack until a design sets
// one).
export default async function LanguageLayout({ children, params }: Props) {
  const lang = languageOrNotFound((await params).lang);
  return (
    <html lang={lang}>
      <body className="flex min-h-screen flex-col bg-oc-surface font-oc-body text-oc-ink">
        <SiteFrame lang={lang}>{children}</SiteFrame>
      </body>
    </html>
  );
}
