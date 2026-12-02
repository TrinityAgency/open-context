import type { Metadata } from 'next';
import { CONTENT, LOCALE, ROOMS, SITE_URL } from '../content';
import { RoomPage } from '../room-page';
import { assertRooms } from '../rooms';

type Props = { params: Promise<{ room: string }> };

// A page per room is built ahead; any other id answers 404.
export const dynamicParams = false;

// A bad or repeated id, or a room without images, stops the build, naming it.
export function generateStaticParams() {
  const { rooms } = CONTENT[LOCALE];
  assertRooms(rooms);
  return rooms.map((room) => ({ room: room.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { room: id } = await params;
  const room = CONTENT[LOCALE].rooms.find((candidate) => candidate.id === id);
  if (!room) return {};
  return {
    title: room.name,
    description: room.summary,
    alternates: { canonical: new URL(`${ROOMS.base}/${id}`, SITE_URL).href },
  };
}

export default async function Page({ params }: Props) {
  const { room } = await params;
  return <RoomPage locale={LOCALE} id={room} />;
}
