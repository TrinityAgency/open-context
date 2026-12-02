import type { Metadata } from 'next';
import Link from 'next/link';
import { RoomDetail } from '@/app/_page-rooms/room-page';
import { assertRooms } from '@/app/_page-rooms/rooms';
import { NextImage } from '@/components/NextImage';
import { labelsFor, roomsFor } from '@/content/hotel';
import { localePath } from '@/content/locale';
import { metadataFor, ROUTES, siteUrl } from '@/content/site';

type Props = { params: Promise<{ lang: string; room: string }> };

// A page per room and language is built ahead; any other id answers 404 (src/app/global-not-found.tsx).
export const dynamicParams = false;

// A bad or repeated id, or a room without a photo, stops the build, naming it.
export function generateStaticParams({ params }: { params: { lang: string } }) {
  const rooms = roomsFor(params.lang);
  assertRooms(rooms);
  return rooms.map((room) => ({ room: room.id }));
}

/** The room `id` in `lang`; every id the page is built for is a room of the context (dynamicParams is false). */
function roomOf(lang: string, id: string) {
  const rooms = roomsFor(lang);
  const room = rooms.find((candidate) => candidate.id === id);
  if (!room) throw new Error(`src/content/hotel.context.json: no room ${id}`);
  return { room, rooms };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, room: id } = await params;
  const { room } = roomOf(lang, id);
  return metadataFor(lang, `${ROUTES.rooms}/${id}`, { title: room.name, description: room.summary });
}

// The room's page: breadcrumbs with their BreadcrumbList data, its pictures, facts and amenities, accessibility, and
// "Book this room" on the hotel's booking engine (or "Ask about this room" without one).
export default async function Room({ params }: Props) {
  const { lang, room: id } = await params;
  const { room, rooms } = roomOf(lang, id);
  const l = labelsFor(lang);
  return (
    <main id="main" tabIndex={-1} className="outline-none">
      <RoomDetail
        room={room}
        rooms={rooms}
        base={localePath(lang, ROUTES.rooms)}
        askHref={localePath(lang, ROUTES.contact)}
        lang={lang}
        home={{ href: localePath(lang, ROUTES.home), label: l.site.nav.home }}
        siteUrl={siteUrl()}
        labels={l.rooms}
        partLabels={{ breadcrumbs: l.breadcrumbs, gallery: l.gallery }}
        LinkComponent={Link}
        ImageComponent={NextImage}
      />
    </main>
  );
}
