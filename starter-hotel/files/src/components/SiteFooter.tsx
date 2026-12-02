import Link from 'next/link';
import { SiteFooter as Footer } from '@/components/site-footer/site-footer';
import { labelsFor } from '@/content/hotel';
import { CONTACT, copyrightFor, footerFor, legalFor, siteFor } from '@/content/site';

/**
 * The site footer in one language: the hotel's name and line, the link columns, the address, email and phone from the
 * context, the legal pages (accessibility among them), the cookie settings button and the copyright line, which names
 * the registration number when the context states one.
 */
export function SiteFooter({ lang }: { lang: string }) {
  return (
    <Footer
      identity={siteFor(lang)}
      columns={footerFor(lang)}
      contact={CONTACT}
      legal={legalFor(lang)}
      cookieSettings
      copyright={copyrightFor(lang)}
      labels={labelsFor(lang).footer}
      LinkComponent={Link}
    />
  );
}
