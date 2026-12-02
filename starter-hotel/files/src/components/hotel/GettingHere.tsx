import Link from 'next/link';
import { LocationSection } from '@/components/section-location/location-section';
import { labelsFor } from '@/content/hotel';
import { CONTACT, MAP, text } from '@/content/site';
import { ConsentGate } from '@/modules/site-cookie-consent';
import { PageIntro } from './PageIntro';

/**
 * Getting here in one language: the page's title, then the address, phone and email from the context and the
 * directions from src/content/text.ts, with the map behind the consent gate when site.ts names one. Server component.
 */
export function GettingHere({ lang }: { lang: string }) {
  const t = text(lang).gettingHere;
  return (
    <main id="main" tabIndex={-1} className="outline-none">
      <PageIntro title={t.title} intro={t.intro} />
      <LocationSection
        id="directions"
        content={{ title: t.section, contact: CONTACT, directions: t.directions, ...(MAP ? { map: MAP } : {}) }}
        Gate={ConsentGate}
        category="media"
        labels={labelsFor(lang).location}
        LinkComponent={Link}
      />
    </main>
  );
}
