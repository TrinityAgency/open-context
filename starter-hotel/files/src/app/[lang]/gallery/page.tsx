import type { Metadata } from 'next';
import { GalleryPage } from '@/components/hotel/GalleryPage';
import { metadataFor, ROUTES, text } from '@/content/site';

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  return metadataFor(lang, ROUTES.gallery, text(lang).gallery.meta);
}

export default async function Page({ params }: Props) {
  const { lang } = await params;
  return <GalleryPage lang={lang} />;
}
