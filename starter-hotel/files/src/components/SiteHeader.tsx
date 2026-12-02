'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { SiteHeader as Header, type SiteHeaderProps } from '@/components/site-header/site-header';
import type { ImageComponent } from '@/components/site-header/site-types';

const NextImage: ImageComponent = ({ alt, ...props }) => <Image alt={alt} {...props} />;

/** One language the site serves: its tag and its name written in it ("Deutsch"). */
export type LanguageChoice = { tag: string; label: string };

export type HeaderProps = Omit<SiteHeaderProps, 'currentPath' | 'languages' | 'LinkComponent' | 'ImageComponent'> & {
  /** The page's language. */
  lang: string;
  /** Every language the site serves, in the switcher's order. With fewer than two, there is no switcher. */
  languages: LanguageChoice[];
  /**
   * Where a language's link leads: `page` (the default), the same page in that language (`/de/rooms` → `/en/rooms`);
   * `home`, that language's home page (the not-found page: an address that does not exist has no other language).
   */
  switchTo?: 'page' | 'home';
};

/** The same address in another language: its first segment, the language, replaced (`/de/rooms` → `/en/rooms`). */
function inLanguage(path: string, tag: string): string {
  return `/${[tag, ...path.split('/').slice(2)].filter(Boolean).join('/')}`;
}

/**
 * The site header with the current path, Next's Link and Image and the language switcher (the client wrapper from
 * src/components/site-header/README.md). A server layout cannot hand functions to a client component, so this wrapper
 * brings them itself and the frame passes only data. Every language's link names the page the visitor is on, read from
 * the path here: the layout above every page cannot know it. Outside Next's router (a test that renders the frame)
 * `usePathname()` gives null: then no item is current and each language links to its home page.
 */
export function SiteHeader({ lang, languages, switchTo = 'page', ...props }: HeaderProps) {
  const path = usePathname() ?? '';
  const options = languages.map(({ tag, label }) => ({ tag, label, href: switchTo === 'home' ? `/${tag}` : inLanguage(path, tag) }));
  return (
    <Header
      {...props}
      currentPath={path}
      languages={options.length >= 2 ? { current: lang, options } : undefined}
      LinkComponent={Link}
      ImageComponent={NextImage}
    />
  );
}
