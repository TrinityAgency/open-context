// The site's pictures: files in public/photos/, each with its text alternative in every language the context lists.
// The sample's pictures are drawings: replace each file with your own photo (same name, or change `src`), its size and
// its `alt` (what the photo shows, for someone who cannot see it). Room photos are keyed by the room's `id` in the
// context; the first is the room's card. src/content/hotel.test.ts fails on a room without a photo, a key that names
// no room, and an `alt` without one of the context's languages.
import type { GalleryImage } from '../components/section-gallery/site-types';
import { pick, type Localized } from '../modules/hotel-context';

export type PhotoRow = { src: string; width: number; height: number; alt: Localized };

export const PHOTO_TABLE: { hero: PhotoRow; gallery: PhotoRow[]; rooms: Record<string, PhotoRow[]> } = {
  hero: {
    src: '/photos/hero.svg',
    width: 1600,
    height: 900,
    alt: { en: 'The house above the bay at sunset', de: 'Das Haus über der Bucht bei Sonnenuntergang' },
  },
  gallery: [
    { src: '/photos/hero.svg', width: 1600, height: 900, alt: { en: 'The house above the bay at sunset', de: 'Das Haus über der Bucht bei Sonnenuntergang' } },
    { src: '/photos/garden.svg', width: 800, height: 1000, alt: { en: 'Two trees and a lounger in the garden', de: 'Zwei Bäume und eine Liege im Garten' } },
    { src: '/photos/breakfast-room.svg', width: 1200, height: 800, alt: { en: 'The breakfast table by the windows', de: 'Der Frühstückstisch an den Fenstern' } },
    { src: '/photos/classic-double-1.svg', width: 1200, height: 800, alt: { en: 'A classic double with its queen bed', de: 'Ein klassisches Doppelzimmer mit Queensize-Bett' } },
    { src: '/photos/garden-twin-1.svg', width: 1200, height: 800, alt: { en: 'The accessible garden twin with two single beds', de: 'Das barrierefreie Gartenzimmer mit zwei Einzelbetten' } },
    { src: '/photos/family-suite-2.svg', width: 1200, height: 800, alt: { en: 'The family suite’s living room with its sofa bed', de: 'Das Wohnzimmer der Familiensuite mit Schlafsofa' } },
  ],
  rooms: {
    'classic-double': [
      { src: '/photos/classic-double-1.svg', width: 1200, height: 800, alt: { en: 'The queen bed under the garden window', de: 'Das Queensize-Bett unter dem Gartenfenster' } },
      { src: '/photos/classic-double-2.svg', width: 1200, height: 800, alt: { en: 'The desk by the window', de: 'Der Schreibtisch am Fenster' } },
    ],
    'garden-twin': [
      { src: '/photos/garden-twin-1.svg', width: 1200, height: 800, alt: { en: 'Two single beds side by side', de: 'Zwei Einzelbetten nebeneinander' } },
      { src: '/photos/garden-twin-2.svg', width: 1200, height: 800, alt: { en: 'The roll-in shower with its seat and grab rails', de: 'Die befahrbare Dusche mit Sitz und Haltegriffen' } },
    ],
    'family-suite': [
      { src: '/photos/family-suite-1.svg', width: 1200, height: 800, alt: { en: 'The bedroom with its king bed', de: 'Das Schlafzimmer mit Kingsize-Bett' } },
      { src: '/photos/family-suite-2.svg', width: 1200, height: 800, alt: { en: 'The living room with the sofa bed', de: 'Das Wohnzimmer mit Schlafsofa' } },
    ],
  },
};

/** The pictures in one language: each `alt` picked, never another language's (a missing one throws, naming it). */
export function photos(lang: string): { hero: GalleryImage; gallery: GalleryImage[]; rooms: Record<string, GalleryImage[]> } {
  const at = ({ src, width, height, alt }: PhotoRow, path: string): GalleryImage => ({ src, width, height, alt: pick(alt, lang, path) });
  return {
    hero: at(PHOTO_TABLE.hero, 'PHOTO_TABLE.hero.alt'),
    gallery: PHOTO_TABLE.gallery.map((row, i) => at(row, `PHOTO_TABLE.gallery[${i}].alt`)),
    rooms: Object.fromEntries(
      Object.entries(PHOTO_TABLE.rooms).map(([id, rows]) => [id, rows.map((row, i) => at(row, `PHOTO_TABLE.rooms.${id}[${i}].alt`))]),
    ),
  };
}
