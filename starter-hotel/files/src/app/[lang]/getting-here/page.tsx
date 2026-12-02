import type { Metadata } from 'next';
import { GettingHere } from '@/components/hotel/GettingHere';
import { metadataFor, ROUTES, text } from '@/content/site';

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  return metadataFor(lang, ROUTES.gettingHere, text(lang).gettingHere.meta);
}

export default async function Page({ params }: Props) {
  const { lang } = await params;
  return <GettingHere lang={lang} />;
}
