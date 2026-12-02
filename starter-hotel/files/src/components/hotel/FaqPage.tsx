import { FaqSection } from '@/components/section-faq/faq-section';
import { faqFor } from '@/content/hotel';
import { text } from '@/content/site';
import { PageIntro } from './PageIntro';

/** The questions in one language: the page's title, then every entry of the context's FAQ, in its order. Server component. */
export function FaqPage({ lang }: { lang: string }) {
  const t = text(lang).faq;
  return (
    <main id="main" tabIndex={-1} className="outline-none">
      <PageIntro title={t.title} intro={t.intro} />
      <FaqSection id="questions" content={{ title: t.section, items: faqFor(lang) }} />
    </main>
  );
}
