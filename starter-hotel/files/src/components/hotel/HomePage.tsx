import Link from 'next/link';
import { Fragment, type ReactNode } from 'react';
import { NextImage } from '@/components/NextImage';
import { CtaSection } from '@/components/section-cta/cta-section';
import { FaqSection } from '@/components/section-faq/faq-section';
import { FeaturesSection } from '@/components/section-features/features-section';
import { HeroSection } from '@/components/section-hero/hero-section';
import { LocationSection } from '@/components/section-location/location-section';
import { StaySearch } from '@/components/section-stay-search/stay-search';
import { TestimonialsSection } from '@/components/section-testimonials/testimonials-section';
import { facilitiesFor, faqFor, HOTEL, labelsFor, roomsFor } from '@/content/hotel';
import { localePath } from '@/content/locale';
import { photos } from '@/content/photos';
import { CONTACT, ctaFor, MAP, ROUTES, text } from '@/content/site';
import type { HomeSection } from '@/content/text';
import { staySearchProps } from '@/modules/hotel-context';
import { ConsentGate } from '@/modules/site-cookie-consent';

const LINK =
  'rounded-oc font-medium text-oc-ink underline underline-offset-2 hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-oc-focus';

/** How many rooms the home page shows; the rest are one link away. */
const TEASER_ROOMS = 3;

/** The home page's questions: the first of the context's FAQ. */
const TOP_QUESTIONS = 3;

/**
 * The home page in one language: the hero with the stay search under it (none without a search mapping), then the
 * sections in TEXT[lang].home.order: highlights, the first rooms, the facilities, the testimonials, where to find us,
 * the top questions and a call to action (Book, or Enquire without an engine). Facts come from the context, words
 * from src/content/text.ts, labels from src/content/labels. Server component.
 */
export function HomePage({ lang }: { lang: string }) {
  const t = text(lang);
  const home = t.home;
  const l = labelsFor(lang);
  const at = (path: string) => localePath(lang, path);
  const cta = ctaFor(lang);
  const stay = staySearchProps(HOTEL, lang);
  const rooms = roomsFor(lang).slice(0, TEASER_ROOMS);

  const sections: Record<HomeSection, ReactNode> = {
    highlights: <FeaturesSection id="highlights" content={home.highlights} />,
    rooms: (
      <section aria-labelledby="home-rooms" className="box-border px-6 py-16 text-oc-ink wrap-break-word">
        <div className="mx-auto max-w-5xl">
          <h2 id="home-rooms" className="m-0 font-oc-heading text-3xl font-semibold tracking-tight">
            {home.rooms.title}
          </h2>
          {home.rooms.intro ? <p className="m-0 mt-4 max-w-2xl text-lg text-oc-ink-body">{home.rooms.intro}</p> : null}
          <ul className="m-0 mt-10 grid list-none grid-cols-1 gap-6 p-0 sm:grid-cols-2 lg:grid-cols-3">
            {rooms.map((room) => {
              const picture = room.images[0];
              return (
                <li key={room.id} className="m-0 flex min-w-0 flex-col overflow-hidden rounded-oc-lg border border-solid border-oc-line p-0">
                  {picture ? (
                    // decoration: the room's name names its link
                    <NextImage src={picture.src} alt="" width={picture.width} height={picture.height} className="m-0 block aspect-[3/2] h-auto w-full object-cover" />
                  ) : null}
                  <div className="box-border flex min-w-0 flex-col gap-2 p-5">
                    <h3 className="m-0 font-oc-heading text-xl font-semibold">
                      <Link href={at(`${ROUTES.rooms}/${room.id}`)} className={LINK}>
                        {room.name}
                      </Link>
                    </h3>
                    <p className="m-0 text-base text-oc-ink-body">{room.summary}</p>
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="m-0 mt-8">
            <Link href={at(ROUTES.rooms)} className={LINK}>
              {l.site.allRooms}
            </Link>
          </p>
        </div>
      </section>
    ),
    facilities: <FeaturesSection id="facilities" content={{ ...home.facilities, items: facilitiesFor(lang) }} layout="rows" />,
    testimonials: <TestimonialsSection id="testimonials" content={home.testimonials} />,
    location: (
      <LocationSection
        id="location"
        content={{
          ...home.location,
          contact: CONTACT,
          directions: t.gettingHere.directions,
          ...(MAP ? { map: MAP } : {}),
        }}
        Gate={ConsentGate}
        category="media"
        labels={l.location}
        LinkComponent={Link}
      />
    ),
    faq: <FaqSection id="questions" content={{ ...home.faq, items: faqFor(lang).slice(0, TOP_QUESTIONS) }} />,
    cta: (
      <CtaSection
        id="plan"
        content={{
          ...home.cta,
          // Book (or Enquire) and Contact; without an engine both lead to the contact page, so it is named once
          ctas: cta.href === at(ROUTES.contact) ? [cta] : [cta, { href: at(ROUTES.contact), label: l.site.nav.contact, variant: 'secondary' as const }],
        }}
        LinkComponent={Link}
      />
    ),
  };

  return (
    <main id="main" tabIndex={-1} className="outline-none">
      <HeroSection
        content={{
          ...home.hero,
          ctas: [cta, { href: at(ROUTES.rooms), label: l.site.allRooms, variant: 'secondary' }],
          image: photos(lang).hero,
        }}
        LinkComponent={Link}
        ImageComponent={NextImage}
      />
      {stay ? <StaySearch {...stay} timeZone={HOTEL.hotel.timezone} labels={l.staySearch} /> : null}
      {home.order.map((key) => (
        <Fragment key={key}>{sections[key]}</Fragment>
      ))}
    </main>
  );
}
