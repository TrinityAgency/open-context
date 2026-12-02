import type { Metadata } from 'next';
import { HouseRules } from '@/components/hotel/HouseRules';
import { metadataFor, ROUTES, text } from '@/content/site';

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  return metadataFor(lang, ROUTES.houseRules, text(lang).houseRules.meta);
}

export default async function Page({ params }: Props) {
  const { lang } = await params;
  return <HouseRules lang={lang} />;
}
