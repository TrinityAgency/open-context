import { fillLabel, ROOMS_LABELS, type RoomsLabels } from './labels';
import type { ImageRef, NavItem } from './site-types';

/**
 * One room type, as the page shows it: text already in the page's language. A card on the overview and a page at
 * `<base>/<id>`. `id` is the URL segment (lowercase letters and digits, joined by single hyphens); keep it when you
 * translate the name, so links to it keep working. There is no price: the booking engine shows prices, live.
 */
export type RoomEntry = {
  id: string;
  name: string;
  /** The card's text, and the room page's description for search engines. */
  summary: string;
  /** The room page's paragraphs. */
  description: string[];
  /** At least one; the first is the card's picture. */
  images: ImageRef[];
  size?: { value: number; unit: 'm2' | 'ft2' };
  /** How many the room sleeps (`max`), and the adults' and children's limits within it. */
  occupancy: { adults: number; children?: number; max: number };
  /** Each kind of bed, its name already in the page's language: `{ label: 'Queen bed', count: 1 }`. */
  beds: { label: string; count: number }[];
  amenities: string[];
  /** Draws the accessibility region on the room's page and the mark on its card. */
  accessible: boolean;
  /** The accessible room's features, one line each. */
  accessibility?: string[];
  view?: string;
  /** The room's own page on the booking engine. Absent: "Ask about this room" points at the contact page. */
  bookHref?: string;
};

const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * Throws for an id that is not lowercase letters and digits joined by single hyphens, for an id used twice and for a
 * room without images, naming the id. `[room]/page.tsx` calls it, so a bad list stops the build.
 */
export function assertRooms(rooms: RoomEntry[]): void {
  const seen = new Set<string>();
  for (const room of rooms) {
    if (!ID.test(room.id)) throw new Error(`rooms: ${room.id} is not an id (a-z, 0-9 and single hyphens)`);
    if (seen.has(room.id)) throw new Error(`rooms: ${room.id} appears twice`);
    if (room.images.length === 0) throw new Error(`rooms: ${room.id} has no image (the card shows the first)`);
    seen.add(room.id);
  }
}

/** The rooms before and after `id` in list order: none before the first, none after the last, no wrap. */
export function roomNeighbours(rooms: RoomEntry[], id: string): { previous?: RoomEntry; next?: RoomEntry } {
  const i = rooms.findIndex((room) => room.id === id);
  if (i < 0) return {};
  const previous = rooms[i - 1];
  const next = rooms[i + 1];
  return { ...(previous ? { previous } : {}), ...(next ? { next } : {}) };
}

/** The overview's path and every room page's, for a sitemap. */
export function roomPaths(rooms: RoomEntry[], base: string): string[] {
  return [base, ...rooms.map((room) => `${base}/${room.id}`)];
}

/**
 * A `site-header` navigation item for the rooms: `{ href: base, label }` (default label: the `overview` label,
 * "Rooms"), whose children are the room pages in list order, after a link to the overview itself when
 * `opts.overview` names it.
 */
export function roomsNav(rooms: RoomEntry[], base: string, opts: { label?: string; overview?: string } = {}): NavItem {
  const overview = opts.overview ? [{ href: base, label: opts.overview }] : [];
  return {
    href: base,
    label: opts.label ?? ROOMS_LABELS.overview,
    children: [...overview, ...rooms.map((room) => ({ href: `${base}/${room.id}`, label: room.name }))],
  };
}

/** A room's size, its number written in the page's language (`26,5 m²` in German), its unit from the labels. */
export function formatRoomSize(size: NonNullable<RoomEntry['size']>, lang: string, labels: RoomsLabels): string {
  const count = new Intl.NumberFormat(lang, { maximumFractionDigits: 1 }).format(size.value);
  return fillLabel(size.unit === 'ft2' ? labels.sizeFt2 : labels.sizeM2, { count });
}

/** A count written in the page's language. */
export function formatCount(n: number, lang: string): string {
  return new Intl.NumberFormat(lang).format(n);
}
