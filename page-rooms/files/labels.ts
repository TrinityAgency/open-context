// `{count}` is replaced by a number written in the page's language; `{name}` and `{label}` by text.
export type RoomsLabels = {
  /** The breadcrumb trail's first link, to the home page (`RoomPage`; `RoomDetail` takes `home`). */
  home: string;
  /** The breadcrumb between Home and a room, and the header item `roomsNav` builds. */
  overview: string;
  /** The room's gallery heading. */
  photos: string;
  /** The heading above the facts. */
  facts: string;
  size: string;
  sizeM2: string;
  sizeFt2: string;
  /**
   * The facts' guests row: `sleeps` with the most guests, then the adults' limit when it is below that and the
   * children's when the room takes children.
   */
  occupancy: string;
  sleeps: string;
  adultsUpTo: string;
  childrenUpTo: string;
  beds: string;
  /** One bed line: `{count}` beds of the kind `{label}`. */
  bed: string;
  view: string;
  amenities: string;
  /** The heading of an accessible room's region. */
  accessibility: string;
  /** That region's text when the room lists no features of its own. */
  accessibleNote: string;
  /** The card's mark on an accessible room. */
  accessible: string;
  /** The link to the room's booking page. */
  book: string;
  /** The link to the contact page, for a room without a booking page. */
  ask: string;
  /** The navigation name of the links to the previous and the next room. */
  pager: string;
  previous: string;
  next: string;
};

export const ROOMS_LABELS: RoomsLabels = {
  home: 'Home',
  overview: 'Rooms',
  photos: 'Photos of the {name}',
  facts: 'At a glance',
  size: 'Size',
  sizeM2: '{count} m²',
  sizeFt2: '{count} sq ft',
  occupancy: 'Guests',
  sleeps: 'Sleeps {count}',
  adultsUpTo: 'Adults: up to {count}',
  childrenUpTo: 'Children: up to {count}',
  beds: 'Beds',
  bed: '{count} × {label}',
  view: 'View',
  amenities: 'In the room',
  accessibility: 'Accessibility',
  accessibleNote: 'This room is accessible. Ask us about the details you need.',
  accessible: 'Accessible',
  book: 'Book this room',
  ask: 'Ask about this room',
  pager: 'More rooms',
  previous: 'Previous room',
  next: 'Next room',
};

/** Fills a label's `{name}` placeholders; a placeholder with no value stays as written. */
export function fillLabel(label: string, values: Record<string, string | number>): string {
  return label.replace(/\{(\w+)\}/g, (match, name: string) => (name in values ? String(values[name]) : match));
}
