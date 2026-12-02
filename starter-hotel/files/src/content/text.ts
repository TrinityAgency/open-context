// The site's own words, per language: the line under its name, what the cookie banner asks for, each page's title,
// description and introduction, and the home page's sections in their order. Facts (rooms, policies, facilities, the
// FAQ, the address) are not here: they live in the context, once. Every language the context lists has an entry;
// src/content/hotel.test.ts fails while one is missing or extra, and on an amount in any text (no prices on the site:
// the booking engine shows them, live).
import type { LocationDirections } from '../components/section-location/location-section';
import type { ConsentCategory } from '../modules/site-cookie-consent';
import type { Feature } from '../components/section-features/site-types';
import type { Testimonial } from '../components/section-testimonials/site-types';

/** A page's title and its description for search engines. */
export type PageMeta = { title: string; description: string };

/** A page of the site's own: its `h1` (`title`) and the line under it, and what search engines read. */
export type PageText = { meta: PageMeta; title: string; intro: string };

/** The home page's sections; `order` draws them in its order, and one left out is not drawn. */
export type HomeSection = 'highlights' | 'rooms' | 'facilities' | 'testimonials' | 'location' | 'faq' | 'cta';

export type SiteText = {
  /** The site's description: the default for search engines, and the footer's line under the hotel's name. */
  tagline: string;
  /**
   * What the cookie banner asks for. `necessary` is always on; `media` is for anything loaded from another host (a
   * map), shown inside ConsentGate.
   */
  consent: ConsentCategory[];
  home: {
    meta: PageMeta;
    /** The hero, with the stay search under it (none when the booking engine has no search mapping). */
    hero: { eyebrow?: string; title: string; lead: string };
    order: HomeSection[];
    highlights: { title: string; intro?: string; items: Feature[] };
    rooms: { title: string; intro?: string };
    facilities: { title: string; intro?: string };
    /**
     * Your guests' own words, with their permission; never invented. The sample's three are marked as samples on the
     * page: replace them, or leave `testimonials` out of `order`.
     */
    testimonials: { title: string; items: Testimonial[] };
    location: { title: string; intro?: string };
    faq: { title: string; intro?: string };
    cta: { title: string; text?: string };
  };
  rooms: PageText;
  gettingHere: PageText & { section: string; directions: LocationDirections[] };
  gallery: PageText & { section: string };
  faq: PageText & { section: string };
  houseRules: PageText;
  contact: PageText;
};

export const TEXT: Record<string, SiteText> = {
  en: {
    tagline: 'A quiet house above the bay, with a garden, twenty rooms and breakfast from the village bakery.',
    consent: [
      { id: 'necessary', label: 'Necessary', description: 'Remembers your choice on this banner. Always on.', required: true },
      { id: 'media', label: 'External media', description: 'Maps from other providers, which may set their own cookies.', required: false },
    ],
    home: {
      meta: { title: 'A quiet house above the bay', description: 'Twenty quiet rooms above the bay, a garden and breakfast every morning.' },
      hero: { eyebrow: 'Sampletown', title: 'A quiet house above the bay', lead: 'Twenty rooms, a garden with loungers under the trees and breakfast every morning.' },
      order: ['highlights', 'rooms', 'facilities', 'testimonials', 'location', 'faq', 'cta'],
      highlights: {
        title: 'Why guests come back',
        items: [
          { title: 'Quiet nights', description: 'The rooms face the garden or the bay, never the road.' },
          { title: 'Breakfast that is worth getting up for', description: 'Bread from the village bakery, fruit and eggs to order.' },
          { title: 'Step-free where it matters', description: 'From the parking to the breakfast room and the garden twin rooms.' },
        ],
      },
      rooms: { title: 'Our rooms', intro: 'Three kinds of room, each with its own bathroom.' },
      facilities: { title: 'In the house', intro: 'What every guest may use during the stay.' },
      testimonials: {
        title: 'What guests say',
        items: [
          { quote: 'We slept with the windows open and heard nothing but the garden.', name: 'Sample guest', role: 'Sample review' },
          { quote: 'The breakfast alone is a reason to come back.', name: 'Sample guest', role: 'Sample review' },
          { quote: 'The garden twin room worked well for my wheelchair, from the car park to the shower.', name: 'Sample guest', role: 'Sample review' },
        ],
      },
      location: { title: 'Find us', intro: 'A short walk from Sampletown station.' },
      faq: { title: 'Questions guests ask' },
      cta: { title: 'Plan your stay', text: 'Choose your dates on our booking page, or write to us with any question.' },
    },
    rooms: {
      meta: { title: 'Rooms', description: 'The classic double, the accessible garden twin and the family suite.' },
      title: 'Rooms',
      intro: 'Three kinds of room, each with its own bathroom and free wifi.',
    },
    gettingHere: {
      meta: { title: 'Getting here', description: 'How to reach the hotel by train and by car.' },
      title: 'Getting here',
      intro: 'The hotel stands above the bay, a short walk from the station.',
      section: 'Address and directions',
      directions: [
        { title: 'By train', lines: ['From Sampletown station, walk up Station Road for ten minutes; the hotel is on the left.'] },
        { title: 'By car', lines: ['Follow the signs to the bay. The car park is behind the house, with two wide spaces near the entrance.'] },
      ],
    },
    gallery: {
      meta: { title: 'Gallery', description: 'Pictures of the house, the garden and the rooms.' },
      title: 'Gallery',
      intro: 'The house, the garden and the rooms.',
      section: 'Pictures of the house',
    },
    faq: {
      meta: { title: 'Questions', description: 'Answers about breakfast, parking, check-in, pets and wifi.' },
      title: 'Questions',
      intro: 'What guests ask us most often. Write to us if your question is not here.',
      section: 'Frequently asked questions',
    },
    houseRules: {
      meta: { title: 'House rules', description: 'Check-in and check-out times, cancellation, children, pets and smoking.' },
      title: 'House rules',
      intro: 'What to know before you arrive.',
    },
    contact: {
      meta: { title: 'Contact', description: 'Write to the hotel or call us.' },
      title: 'Contact',
      intro: 'Ask us anything about your stay. We answer every message ourselves.',
    },
  },
  de: {
    tagline: 'Ein ruhiges Haus über der Bucht, mit Garten, zwanzig Zimmern und Frühstück vom Bäcker im Ort.',
    consent: [
      { id: 'necessary', label: 'Notwendig', description: 'Speichert Ihre Auswahl in diesem Banner. Immer aktiv.', required: true },
      { id: 'media', label: 'Externe Medien', description: 'Karten anderer Anbieter, die eigene Cookies setzen können.', required: false },
    ],
    home: {
      meta: { title: 'Ein ruhiges Haus über der Bucht', description: 'Zwanzig ruhige Zimmer über der Bucht, ein Garten und jeden Morgen Frühstück.' },
      hero: { eyebrow: 'Sampletown', title: 'Ein ruhiges Haus über der Bucht', lead: 'Zwanzig Zimmer, ein Garten mit Liegen unter den Bäumen und jeden Morgen Frühstück.' },
      order: ['highlights', 'rooms', 'facilities', 'testimonials', 'location', 'faq', 'cta'],
      highlights: {
        title: 'Warum Gäste wiederkommen',
        items: [
          { title: 'Ruhige Nächte', description: 'Die Zimmer gehen zum Garten oder zur Bucht, nie zur Straße.' },
          { title: 'Ein Frühstück, für das sich das Aufstehen lohnt', description: 'Brot vom Bäcker im Ort, Obst und Eier nach Wunsch.' },
          { title: 'Stufenlos, wo es darauf ankommt', description: 'Vom Parkplatz bis zum Frühstücksraum und in die Gartenzimmer.' },
        ],
      },
      rooms: { title: 'Unsere Zimmer', intro: 'Drei Arten von Zimmern, jedes mit eigenem Bad.' },
      facilities: { title: 'Im Haus', intro: 'Was alle Gäste während des Aufenthalts nutzen können.' },
      testimonials: {
        title: 'Was Gäste sagen',
        items: [
          { quote: 'Wir haben bei offenem Fenster geschlafen und nur den Garten gehört.', name: 'Beispielgast', role: 'Beispielbewertung' },
          { quote: 'Schon das Frühstück ist ein Grund wiederzukommen.', name: 'Beispielgast', role: 'Beispielbewertung' },
          { quote: 'Das Gartenzimmer passte gut zu meinem Rollstuhl, vom Parkplatz bis zur Dusche.', name: 'Beispielgast', role: 'Beispielbewertung' },
        ],
      },
      location: { title: 'So finden Sie uns', intro: 'Ein kurzer Weg vom Bahnhof Sampletown.' },
      faq: { title: 'Was Gäste fragen' },
      cta: { title: 'Planen Sie Ihren Aufenthalt', text: 'Wählen Sie Ihre Daten auf unserer Buchungsseite, oder schreiben Sie uns mit jeder Frage.' },
    },
    rooms: {
      meta: { title: 'Zimmer', description: 'Das klassische Doppelzimmer, das barrierefreie Gartenzimmer und die Familiensuite.' },
      title: 'Zimmer',
      intro: 'Drei Arten von Zimmern, jedes mit eigenem Bad und kostenlosem WLAN.',
    },
    gettingHere: {
      meta: { title: 'Anreise', description: 'So erreichen Sie das Hotel mit dem Zug und mit dem Auto.' },
      title: 'Anreise',
      intro: 'Das Hotel liegt über der Bucht, wenige Gehminuten vom Bahnhof.',
      section: 'Adresse und Anfahrt',
      directions: [
        { title: 'Mit dem Zug', lines: ['Vom Bahnhof Sampletown gehen Sie zehn Minuten die Station Road hinauf; das Hotel liegt links.'] },
        { title: 'Mit dem Auto', lines: ['Folgen Sie den Schildern zur Bucht. Der Parkplatz liegt hinter dem Haus, mit zwei breiten Plätzen nahe dem Eingang.'] },
      ],
    },
    gallery: {
      meta: { title: 'Galerie', description: 'Bilder vom Haus, vom Garten und von den Zimmern.' },
      title: 'Galerie',
      intro: 'Das Haus, der Garten und die Zimmer.',
      section: 'Bilder vom Haus',
    },
    faq: {
      meta: { title: 'Fragen', description: 'Antworten zu Frühstück, Parken, Check-in, Haustieren und WLAN.' },
      title: 'Fragen',
      intro: 'Was Gäste uns am häufigsten fragen. Schreiben Sie uns, wenn Ihre Frage nicht dabei ist.',
      section: 'Häufige Fragen',
    },
    houseRules: {
      meta: { title: 'Hausregeln', description: 'Check-in und Check-out, Stornierung, Kinder, Haustiere und Rauchen.' },
      title: 'Hausregeln',
      intro: 'Was Sie vor der Anreise wissen sollten.',
    },
    contact: {
      meta: { title: 'Kontakt', description: 'Schreiben Sie dem Hotel oder rufen Sie uns an.' },
      title: 'Kontakt',
      intro: 'Fragen Sie uns alles zu Ihrem Aufenthalt. Wir beantworten jede Nachricht selbst.',
    },
  },
};
