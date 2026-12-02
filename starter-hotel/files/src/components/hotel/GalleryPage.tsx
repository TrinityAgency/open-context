import { NextImage } from '@/components/NextImage';
import { GallerySection } from '@/components/section-gallery/gallery-section';
import { labelsFor } from '@/content/hotel';
import { photos } from '@/content/photos';
import { text } from '@/content/site';
import { PageIntro } from './PageIntro';

/** The gallery in one language: the page's title, then every picture of src/content/photos.ts' gallery. Server component. */
export function GalleryPage({ lang }: { lang: string }) {
  const t = text(lang).gallery;
  return (
    <main id="main" tabIndex={-1} className="outline-none">
      <PageIntro title={t.title} intro={t.intro} />
      <GallerySection
        id="pictures"
        content={{ title: t.section, images: photos(lang).gallery }}
        labels={labelsFor(lang).gallery}
        ImageComponent={NextImage}
      />
    </main>
  );
}
