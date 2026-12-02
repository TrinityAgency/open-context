// The site's languages: the context's `languages` (src/content/hotel.context.json), every one served at once under
// its own path (/en/rooms, /de/rooms). Routes stay English in every language. Adding a language is data only:
// AGENTS.md, "Adding a language", names the six places (the context and five files in src/content/).
import { HOTEL } from './hotel';

/** A language tag as the context lists it: BCP 47 in its canonical form ('en', 'de', 'pt-BR', 'zh-Hant'). */
export type Locale = string;

/** Every language the site serves, in the context's order: the switcher's order too. */
export const LANGUAGES: readonly Locale[] = HOTEL.languages.list;

/** The language `/` leads to, and the not-found page's for an address that names no language. */
export const DEFAULT_LANGUAGE: Locale = HOTEL.languages.default;

/** A page's path in one language: `localePath('de', '/rooms')` is `/de/rooms`, `localePath('de', '/')` is `/de`. */
export function localePath(lang: Locale, path: string): string {
  const rest = path === '/' ? '' : path.startsWith('/') ? path : `/${path}`;
  return `/${lang}${rest}`;
}

/** The language an address is in: its first segment when that is a language the site serves, else the default. */
export function languageOfPath(path: string, languages: readonly Locale[] = LANGUAGES, defaultLanguage: Locale = DEFAULT_LANGUAGE): Locale {
  const first = path.split(/[?#]/)[0]?.split('/')[1] ?? '';
  return languages.includes(first) ? first : defaultLanguage;
}

/**
 * The same page in every language (`languages`) and the page for a reader whose language is none of them
 * (`xDefault`: the default language's), as `pageMetadata`'s `alternates` takes them: `pageAlternates('/rooms')` is
 * `{ languages: { en: '/en/rooms', de: '/de/rooms' }, xDefault: '/en/rooms' }`.
 */
export function pageAlternates(
  path: string,
  languages: readonly Locale[] = LANGUAGES,
  defaultLanguage: Locale = DEFAULT_LANGUAGE,
): { languages: Record<Locale, string>; xDefault: string } {
  return {
    languages: Object.fromEntries(languages.map((tag) => [tag, localePath(tag, path)])),
    xDefault: localePath(defaultLanguage, path),
  };
}
