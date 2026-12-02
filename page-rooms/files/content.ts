// The page's sample content, in English and German: an invented hotel. Replace it with your own; keep the shapes.
import type { RoomEntry } from './rooms';

/** The page's language: picks the text below. Set it to 'de' for the German set (and `lang` in your root layout). */
export const LOCALE = 'en' as 'en' | 'de';

/** Your site's absolute URL: the breadcrumbs' data and each room page's canonical URL. */
export const SITE_URL = 'https://example.com';

/**
 * Where this folder is served (app/page-rooms → /page-rooms; rename the folder and set `base` to match), and the page
 * a room without a booking link points at ("Ask about this room").
 */
export const ROOMS = { base: '/page-rooms', askHref: '/contact' };

/** The overview's title and description (each room page takes its own name and summary). */
export const META: Record<'en' | 'de', { title: string; description: string }> = {
  en: {
    title: 'Rooms – Sample Bay Hotel',
    description: 'The three kinds of room at the Sample Bay Hotel: what each holds, how many it sleeps and its view.',
  },
  de: {
    title: 'Zimmer – Sample Bay Hotel',
    description: 'Die drei Zimmerarten im Sample Bay Hotel: was jede bietet, für wie viele Gäste und mit welcher Aussicht.',
  },
};

export type RoomsContent = {
  /** The overview's `h1`, and the breadcrumb between Home and a room. */
  title: string;
  intro?: string;
  /** In the order of the overview's cards and of the previous and next links. */
  rooms: RoomEntry[];
};

// Sample pictures as inline SVG, so nothing loads from another host. Replace them with your own files.
// Greys are black at an opacity: the kit allows no colour literal.
const g = (opacity: number) => `fill="black" fill-opacity="${opacity}"`;
const svg = (body: string) =>
  'data:image/svg+xml,' +
  encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 800"><rect width="1200" height="800" ${g(0.06)}/>${body}</svg>`);
// a bed seen from its foot, a window, a bathroom: three shapes the samples reuse
const BED = svg(
  `<rect x="0" y="560" width="1200" height="240" ${g(0.08)}/><rect x="760" y="120" width="300" height="300" ${g(0.1)}/>` +
    `<rect x="240" y="380" width="620" height="260" rx="24" ${g(0.22)}/><rect x="280" y="330" width="250" height="90" rx="30" ${g(0.14)}/>` +
    `<rect x="570" y="330" width="250" height="90" rx="30" ${g(0.14)}/>`,
);
const TWIN = svg(
  `<rect x="0" y="560" width="1200" height="240" ${g(0.08)}/><rect x="460" y="110" width="280" height="300" ${g(0.1)}/>` +
    `<rect x="150" y="400" width="360" height="230" rx="20" ${g(0.22)}/><rect x="690" y="400" width="360" height="230" rx="20" ${g(0.22)}/>`,
);
const BATH = svg(
  `<rect x="140" y="140" width="420" height="560" rx="16" ${g(0.12)}/><circle cx="350" cy="230" r="50" ${g(0.2)}/>` +
    `<rect x="700" y="420" width="360" height="200" rx="40" ${g(0.2)}/><rect x="820" y="150" width="120" height="160" rx="12" ${g(0.14)}/>`,
);
const LIVING = svg(
  `<rect x="0" y="580" width="1200" height="220" ${g(0.08)}/><rect x="120" y="120" width="960" height="320" ${g(0.08)}/>` +
    `<rect x="240" y="430" width="520" height="190" rx="30" ${g(0.22)}/><circle cx="930" cy="520" r="80" ${g(0.16)}/>`,
);
const picture = (src: string, alt: string) => ({ src, alt, width: 1200, height: 800 });

const BOOK = 'https://book.example.com/rooms';

export const CONTENT: Record<'en' | 'de', RoomsContent> = {
  en: {
    title: 'Rooms',
    intro: 'Three kinds of room, twenty in all: each has its own bathroom, and one is built step-free.',
    rooms: [
      {
        id: 'classic-double',
        name: 'Classic Double',
        summary: 'A quiet double room facing the garden.',
        description: [
          'Our classic double has a queen bed, a desk by the window and a bathroom with a walk-in shower.',
          'The windows open onto the garden, so the room stays quiet at night.',
        ],
        images: [picture(BED, 'The queen bed under the window'), picture(BATH, 'The bathroom with its walk-in shower')],
        size: { value: 22, unit: 'm2' },
        occupancy: { adults: 2, max: 2 },
        beds: [{ label: 'Queen bed', count: 1 }],
        amenities: ['Walk-in shower', 'Desk', 'Free wifi'],
        accessible: false,
        view: 'Garden',
        bookHref: `${BOOK}/CD?hotel=123`,
      },
      {
        id: 'garden-twin',
        name: 'Accessible Garden Twin',
        summary: 'A step-free twin room on the ground floor.',
        description: [
          'The garden twin is on the ground floor, with step-free access from the entrance, a wide door and a roll-in shower with a seat and grab rails.',
          'Two single beds can stand apart or together.',
        ],
        images: [picture(TWIN, 'Two single beds side by side'), picture(BATH, 'The roll-in shower with a seat')],
        size: { value: 28, unit: 'm2' },
        occupancy: { adults: 2, max: 2 },
        beds: [{ label: 'Single bed', count: 2 }],
        amenities: ['Roll-in shower', 'Terrace door to the garden', 'Free wifi'],
        accessible: true,
        accessibility: ['Step-free route from the entrance', 'Door 90 cm wide', 'Shower seat and grab rails', 'Visual door alarm'],
        view: 'Garden',
        bookHref: `${BOOK}/GT?hotel=123`,
      },
      {
        id: 'family-suite',
        name: 'Family Suite',
        summary: 'Two rooms under one door, for up to four guests.',
        description: [
          'The family suite has a bedroom with a king bed and a living room with a sofa bed, joined by a sliding door.',
          'A cot is free on request. The windows look out over the bay.',
        ],
        images: [
          picture(LIVING, 'The living room with its sofa bed'),
          picture(BED, 'The king bed in the bedroom'),
          picture(BATH, 'The bathroom with a bathtub'),
        ],
        size: { value: 38, unit: 'm2' },
        occupancy: { adults: 2, children: 2, max: 4 },
        beds: [
          { label: 'King bed', count: 1 },
          { label: 'Sofa bed', count: 1 },
        ],
        amenities: ['Separate living room', 'Bathtub', 'Cot on request', 'Free wifi'],
        accessible: false,
        view: 'Bay',
      },
    ],
  },
  de: {
    title: 'Zimmer',
    intro: 'Drei Zimmerarten, zwanzig Zimmer: jedes mit eigenem Bad, eines stufenlos gebaut.',
    rooms: [
      {
        id: 'classic-double',
        name: 'Klassisches Doppelzimmer',
        summary: 'Ein ruhiges Doppelzimmer zum Garten.',
        description: [
          'Unser klassisches Doppelzimmer hat ein Queensize-Bett, einen Schreibtisch am Fenster und ein Bad mit ebenerdiger Dusche.',
          'Die Fenster gehen zum Garten, so bleibt das Zimmer nachts ruhig.',
        ],
        images: [picture(BED, 'Das Queensize-Bett unter dem Fenster'), picture(BATH, 'Das Bad mit ebenerdiger Dusche')],
        size: { value: 22, unit: 'm2' },
        occupancy: { adults: 2, max: 2 },
        beds: [{ label: 'Queensize-Bett', count: 1 }],
        amenities: ['Ebenerdige Dusche', 'Schreibtisch', 'Kostenloses WLAN'],
        accessible: false,
        view: 'Garten',
        bookHref: `${BOOK}/CD?hotel=123`,
      },
      {
        id: 'garden-twin',
        name: 'Barrierefreies Gartenzimmer mit zwei Betten',
        summary: 'Ein stufenloses Zweibettzimmer im Erdgeschoss.',
        description: [
          'Das Gartenzimmer liegt im Erdgeschoss, mit stufenlosem Zugang vom Eingang, einer breiten Tür und einer befahrbaren Dusche mit Sitz und Haltegriffen.',
          'Die zwei Einzelbetten stehen getrennt oder zusammen.',
        ],
        images: [picture(TWIN, 'Zwei Einzelbetten nebeneinander'), picture(BATH, 'Die befahrbare Dusche mit Sitz')],
        size: { value: 28, unit: 'm2' },
        occupancy: { adults: 2, max: 2 },
        beds: [{ label: 'Einzelbett', count: 2 }],
        amenities: ['Befahrbare Dusche', 'Terrassentür zum Garten', 'Kostenloses WLAN'],
        accessible: true,
        accessibility: ['Stufenloser Weg vom Eingang', 'Tür 90 cm breit', 'Duschsitz und Haltegriffe', 'Optischer Türalarm'],
        view: 'Garten',
        bookHref: `${BOOK}/GT?hotel=123`,
      },
      {
        id: 'family-suite',
        name: 'Familiensuite',
        summary: 'Zwei Räume hinter einer Tür, für bis zu vier Gäste.',
        description: [
          'Die Familiensuite hat ein Schlafzimmer mit Kingsize-Bett und ein Wohnzimmer mit Schlafsofa, verbunden durch eine Schiebetür.',
          'Ein Kinderbett stellen wir auf Wunsch kostenlos dazu. Die Fenster gehen zur Bucht.',
        ],
        images: [
          picture(LIVING, 'Das Wohnzimmer mit Schlafsofa'),
          picture(BED, 'Das Kingsize-Bett im Schlafzimmer'),
          picture(BATH, 'Das Bad mit Badewanne'),
        ],
        size: { value: 38, unit: 'm2' },
        occupancy: { adults: 2, children: 2, max: 4 },
        beds: [
          { label: 'Kingsize-Bett', count: 1 },
          { label: 'Schlafsofa', count: 1 },
        ],
        amenities: ['Eigenes Wohnzimmer', 'Badewanne', 'Kinderbett auf Wunsch', 'Kostenloses WLAN'],
        accessible: false,
        view: 'Bucht',
      },
    ],
  },
};
