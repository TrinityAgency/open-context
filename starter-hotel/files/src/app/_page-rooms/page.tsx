import type { Metadata } from 'next';
import { LOCALE, META } from './content';
import { RoomsPage } from './rooms-page';

export const metadata: Metadata = META[LOCALE];

export default function Page() {
  return <RoomsPage locale={LOCALE} />;
}
