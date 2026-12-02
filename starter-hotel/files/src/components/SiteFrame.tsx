import type { ReactNode } from 'react';
import { CallButton } from '@/components/site-call-button/call-button';
import { labelsFor } from '@/content/hotel';
import { LANGUAGES, localePath } from '@/content/locale';
import { callFor, ctaFor, navFor, SITE, text } from '@/content/site';
import { ConsentProvider } from '@/modules/site-cookie-consent';
import { SiteFooter } from './SiteFooter';
import { SiteHeader } from './SiteHeader';

/**
 * Everything around a page in one language, inside `<body>`: the consent provider (its banner until a choice is made;
 * the footer's "cookie settings" reopens it), the header with the navigation, the language switcher and "Book" (or
 * "Enquire" without a booking engine), the page, the footer and the call button. Every page brings its own
 * `<main id="main">`, the skip link's target. src/app/[lang]/layout.tsx and src/app/global-not-found.tsx both draw it.
 */
export function SiteFrame({ lang, switchTo, children }: { lang: string; switchTo?: 'page' | 'home'; children: ReactNode }) {
  const l = labelsFor(lang);
  return (
    <ConsentProvider categories={text(lang).consent} labels={l.consent}>
      <SiteHeader
        lang={lang}
        identity={{ name: SITE.name }}
        homeHref={localePath(lang, '/')}
        nav={navFor(lang)}
        cta={ctaFor(lang)}
        languages={LANGUAGES.map((tag) => ({ tag, label: labelsFor(tag).site.languageName }))}
        switchTo={switchTo}
        labels={l.header}
      />
      <div className="flex-1">{children}</div>
      <SiteFooter lang={lang} />
      {/* the bar on a phone (a thin strip along the bottom edge, so the stay search under the hero stays clear), the
          card from md */}
      <CallButton content={callFor(lang)} layout="bar" labels={l.call} />
    </ConsentProvider>
  );
}
