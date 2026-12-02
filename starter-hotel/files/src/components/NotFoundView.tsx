import Link from 'next/link';
import { NotFoundView as View } from '@/app/_page-404-error/not-found-view';
import { labelsFor } from '@/content/hotel';
import { localePath } from '@/content/locale';
import { ROUTES } from '@/content/site';

/**
 * The page for an address the site does not have, in one language: `<main id="main">` with one `h1`, a line of text
 * and the ways onward (that language's home page, the rooms and the contact page). src/app/global-not-found.tsx draws
 * it, in the language the address names, else the default.
 */
export function NotFoundView({ lang }: { lang: string }) {
  const l = labelsFor(lang).site;
  const at = (path: string) => localePath(lang, path);
  return (
    <View
      content={{
        ...l.notFound,
        links: [
          { href: at(ROUTES.home), label: l.nav.home },
          { href: at(ROUTES.rooms), label: l.nav.rooms },
          { href: at(ROUTES.contact), label: l.nav.contact },
        ],
      }}
      LinkComponent={Link}
    />
  );
}
