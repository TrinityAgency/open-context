// Derived from blog-post-page 2.1.0 (same markup, its tokens as design-tokens' utilities): types through @/, text from
// src/content/blog.ts.
import { useId, type ComponentProps } from 'react';
import type { Author, ImageComponent, LinkComponent } from '@/components/blog-card/site-types';
import type { BlogText } from '@/content/blog';

function PlainLink(props: ComponentProps<LinkComponent>) {
  return <a {...props} />;
}

function PlainImage({ src, alt, width, height, className }: ComponentProps<ImageComponent>) {
  return <img src={src} alt={alt} width={width} height={height} className={className} />;
}

export type AuthorBoxProps = {
  /** The post's authors, in its `authorIds` order. */
  authors: Author[];
  labels: Pick<BlogText['post'], 'writtenBy' | 'authorWebsite'>;
  /** Where an author's name links: `blogPaths(base)` fits. */
  paths: { author: (id: string) => string };
  /** Renders the name links and a website on this site; pass next/link's Link in a Next app. Default: a plain `a`. */
  LinkComponent?: LinkComponent;
  /** Renders the portraits. Default: a plain `img`, as the post page draws the post's picture. */
  ImageComponent?: ImageComponent;
  className?: string;
};

const LINK =
  'text-oc-ink underline underline-offset-2 hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-oc-focus';

/** A bio's paragraphs: split on blank lines, trimmed, empty ones left out. */
function bioParagraphs(bio: string | undefined): string[] {
  return (bio ?? '')
    .split(/\r?\n[ \t]*\r?\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
}

/**
 * "Written by": per author a portrait (when the author has an image), the name linking to the author's page, the
 * bio's paragraphs and the author's website (when set). A region named by its `h2`; each name is an `h3`. Draws
 * nothing for no author.
 */
export function AuthorBox({
  authors,
  labels,
  paths,
  LinkComponent: Link = PlainLink,
  ImageComponent: Image = PlainImage,
  className,
}: AuthorBoxProps) {
  const titleId = useId();
  if (!authors.length) return null;
  return (
    <section aria-labelledby={titleId} className={['max-w-3xl', className].filter(Boolean).join(' ')}>
      <h2 id={titleId} className="m-0 text-2xl font-bold font-oc-heading">
        {labels.writtenBy}
      </h2>
      <ul className="m-0 mt-6 grid list-none grid-cols-1 gap-8 p-0">
        {authors.map((author) => (
          <li key={author.id} className="m-0 flex min-w-0 flex-col gap-4 p-0 sm:flex-row sm:items-start">
            {author.image ? (
              <Image
                src={author.image.src}
                alt={author.image.alt}
                width={author.image.width}
                height={author.image.height}
                className="m-0 block h-20 w-20 shrink-0 rounded-full object-cover"
              />
            ) : null}
            <div className="min-w-0">
              <h3 className="m-0 text-lg font-semibold leading-snug font-oc-heading">
                <Link href={paths.author(author.id)} className={LINK}>
                  {author.name}
                </Link>
              </h3>
              {bioParagraphs(author.bio).map((paragraph) => (
                <p key={paragraph} className="m-0 mt-2 text-base leading-relaxed text-oc-ink-body">
                  {paragraph}
                </p>
              ))}
              {author.url ? (
                <p className="m-0 mt-3 text-sm">
                  {/^\/(?![/\\])/.test(author.url) ? (
                    <Link href={author.url} className={LINK}>
                      {labels.authorWebsite}
                    </Link>
                  ) : (
                    <a href={author.url} rel="noopener noreferrer" className={LINK}>
                      {labels.authorWebsite}
                    </a>
                  )}
                </p>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
