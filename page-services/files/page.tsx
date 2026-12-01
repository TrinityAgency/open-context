import type { Metadata } from 'next';
import { LOCALE, META } from './content';
import { ServicesPage } from './services-page';

export const metadata: Metadata = META[LOCALE];

export default function Page() {
  return <ServicesPage locale={LOCALE} />;
}
