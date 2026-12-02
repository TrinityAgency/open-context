'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { LABELS } from '@/content/labels';
import { ErrorView } from '../_page-404-error/error-view';

// Shown when a page throws while rendering, in the page's language. Its text: the `error` labels of
// src/content/labels (the site's own) and the part's (`tryAgain`, `reference`). A client component, as Next requires;
// it reads the labels only, never the context.
export default function ErrorBoundary({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const lang = useParams<{ lang: string }>()?.lang ?? '';
  const labels = LABELS[lang] ?? Object.values(LABELS)[0];
  if (!labels) return null;
  const { title, text, home } = labels.site.error;
  return (
    <ErrorView
      error={error}
      reset={reset}
      content={{ title, text, home: { href: `/${lang}`, label: home } }}
      labels={labels.error}
      LinkComponent={Link}
    />
  );
}
