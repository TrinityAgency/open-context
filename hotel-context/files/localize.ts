import type { Localized } from './hotel-types';

/**
 * The text in one language. A missing or empty text throws, naming the language and, when given, the path; it never
 * falls back to another language, so a page in one language never shows another's text.
 */
export function pick(text: Localized, lang: string, path?: string): string {
  const value = Object.hasOwn(text, lang) ? text[lang] : undefined;
  if (value === undefined || value.trim() === '') throw new Error(`missing ${lang}${path ? ` at ${path}` : ''}`);
  return value;
}
