import { headers } from 'next/headers';
import { NotFoundView } from '@/components/NotFoundView';
import { SiteFrame } from '@/components/SiteFrame';
import { labelsFor } from '@/content/hotel';
import { languageOfPath } from '@/content/locale';
import { SITE } from '@/content/site';
import { PATH_HEADER } from '@/proxy';
import './globals.css';

// Shown, with HTTP 404, for every address the site does not have: /does-not-exist and /xx/rooms in the default
// language, /de/does-not-exist in German. Every page lives below its language, so no layout sits above this page: it
// draws the whole document and the frame itself, in the language the address names (src/proxy.ts hands it the path).
// Next draws it on the server, with JavaScript or without. A notFound() call below src/app/[lang] would not reach it
// (measured on Next 16.4 and 16.5: Next answers 404 with its own bare page, blank without JavaScript), so pages there
// call none, but for an unlisted language on a page drawn per request (src/app/[lang]/layout.tsx says why).
export default async function GlobalNotFound() {
  const lang = languageOfPath((await headers()).get(PATH_HEADER) ?? '');
  const { title } = labelsFor(lang).site.notFound;
  return (
    <html lang={lang}>
      <body className="flex min-h-screen flex-col bg-oc-surface font-oc-body text-oc-ink">
        <title>{`${title} | ${SITE.name}`}</title>
        <SiteFrame lang={lang} switchTo="home">
          <NotFoundView lang={lang} />
        </SiteFrame>
      </body>
    </html>
  );
}
