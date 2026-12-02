import type { MetadataRoute } from 'next';
import { LANGUAGES, localePath, pageAlternates } from '@/content/locale';
import { pagePaths, siteUrl } from '@/content/site';

// Every page in every language, each with its alternates (every language and x-default), absolute on the site's URL.
// The pages come from ROUTES and the rooms (src/content/site.ts): add a new page there. `/` (a redirect) and the
// not-found page are not listed.
export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  return pagePaths().flatMap((path) => {
    const { languages, xDefault } = pageAlternates(path);
    const alternates = {
      languages: {
        ...Object.fromEntries(Object.entries(languages).map(([tag, href]) => [tag, `${base}${href}`])),
        'x-default': `${base}${xDefault}`,
      },
    };
    return LANGUAGES.map((lang) => ({ url: `${base}${localePath(lang, path)}`, alternates }));
  });
}
