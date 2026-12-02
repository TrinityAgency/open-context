import type { Metadata } from 'next';
import Link from 'next/link';
import { RoomsOverview } from '@/app/_page-rooms/rooms-page';
import { NextImage } from '@/components/NextImage';
import { labelsFor, roomsFor } from '@/content/hotel';
import { localePath } from '@/content/locale';
import { metadataFor, ROUTES, text } from '@/content/site';

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  return metadataFor(lang, ROUTES.rooms, text(lang).rooms.meta);
}

// Every room type as a card, from the context (src/content/hotel.ts maps it onto page-rooms' views).
export default async function Rooms({ params }: Props) {
  const { lang } = await params;
  const t = text(lang).rooms;
  return (
    <main id="main" tabIndex={-1} className="outline-none">
      <RoomsOverview
        title={t.title}
        intro={t.intro}
        rooms={roomsFor(lang)}
        base={localePath(lang, ROUTES.rooms)}
        lang={lang}
        labels={labelsFor(lang).rooms}
        LinkComponent={Link}
        ImageComponent={NextImage}
      />
    </main>
  );
}
