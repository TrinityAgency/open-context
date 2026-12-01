// Derived from blog-post-page 2.1.0 (same markup, its tokens as design-tokens' utilities): parts through @/, text from
// src/content/blog.ts, plus the newsletter signup in the aside under the table of contents.
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { subscribeAction } from '@/app/newsletter-action';
import { BlogCard } from '@/components/blog-card/blog-card';
import { formatPostDate } from '@/components/blog-card/format-date';
import { BLOG_CARD_LABELS } from '@/components/blog-card/labels';
import { BLOG_CARD_LABELS_DE } from '@/components/blog-card/labels.de';
import { NEWSLETTER_LABELS } from '@/components/blog-newsletter-cta/labels';
import { NEWSLETTER_LABELS_DE } from '@/components/blog-newsletter-cta/labels.de';
import { NewsletterCta } from '@/components/blog-newsletter-cta/newsletter-cta';
import { SHARE_LABELS } from '@/components/blog-share-buttons/labels';
import { SHARE_LABELS_DE } from '@/components/blog-share-buttons/labels.de';
import { ShareButtons } from '@/components/blog-share-buttons/share-buttons';
import { Breadcrumbs } from '@/components/component-breadcrumbs/breadcrumbs';
import { BREADCRUMBS_LABELS } from '@/components/component-breadcrumbs/labels';
import { BREADCRUMBS_LABELS_DE } from '@/components/component-breadcrumbs/labels.de';
import { BLOG, BLOG_TEXT, blog as defaultBlog, blogMetadata, paths } from '@/content/blog';
import type { Locale } from '@/content/locale';
import { SITE, siteUrl } from '@/content/site';
import type { Blog } from '@/utils/blog-content/blog';
import { relatedPosts } from '@/utils/blog-content/collection';
import { mdxComponents } from '@/utils/blog-content/mdx-components';
import { JsonLd, absoluteUrl, articleJsonLd } from '@/utils/site-seo';
import { AuthorBox } from './author-box';
import { postNeighbours } from './post-neighbours';
import { ReadingProgress } from './reading-progress';
import { TableOfContents } from './table-of-contents';

// BLOG's switches, read through a type a blog.ts written for 2.1.0 (without them) also fits: both are then off.
const SWITCHES: { dir: string; pager?: boolean; authorBox?: boolean } = BLOG;

const LABELS = {
  en: { card: BLOG_CARD_LABELS, share: SHARE_LABELS, trail: BREADCRUMBS_LABELS, newsletter: NEWSLETTER_LABELS },
  de: { card: BLOG_CARD_LABELS_DE, share: SHARE_LABELS_DE, trail: BREADCRUMBS_LABELS_DE, newsletter: NEWSLETTER_LABELS_DE },
};
const AUTHOR_LINK =
  'text-oc-ink underline underline-offset-2 hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-oc-focus';
// The aside holds the table of contents (2+ headings) and the signup. Below lg it sits above the post and shows only
// the table of contents (the header's Subscribe link leads to the signup on the home page); without one it is hidden.
const ASIDE = 'min-w-0 lg:sticky lg:top-6 lg:col-start-2 lg:row-start-1 lg:self-start';
const ASIDE_WIDE_ONLY = 'hidden min-w-0 lg:sticky lg:top-6 lg:col-start-2 lg:row-start-1 lg:block lg:self-start';
const MDX = mdxComponents({ LinkComponent: Link });
const PAGER_LINK =
  'box-border flex min-w-0 flex-col gap-1 rounded-oc-lg border border-solid border-oc-line p-4 text-oc-ink no-underline hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-oc-focus';

export type PostPageProps = {
  locale: Locale;
  slug: string;
  /** Where the posts come from. Default: the site's blog (src/content/blog.ts). */
  blog?: Blog;
  /** Links to the newer and the older post after the related posts. Default: BLOG.pager (off). */
  pager?: boolean;
  /** "Written by" with each author's portrait, bio and website, after the share links. Default: BLOG.authorBox (off). */
  authorBox?: boolean;
};

/**
 * The route's metadata for one post: title, description, the canonical URL (the post's own, or its `source.url`
 * when the front matter sets `source.canonical: true`), Open Graph `article` with dates and authors, the Twitter card
 * and the feed links (blogMetadata). Nothing for a missing, draft or scheduled slug. src/app/blog/[slug]/page.tsx's
 * generateMetadata calls it.
 */
export async function postMetadata({ slug, blog = defaultBlog }: Pick<PostPageProps, 'slug' | 'blog'>): Promise<Metadata> {
  const loaded = await blog.getPost(slug);
  if (!loaded) return {};
  const { post } = loaded;
  const authors = await blog.getAuthors();
  return blogMetadata({
    path: post.source?.canonical ? post.source.url : paths.post(post.slug),
    title: post.title,
    description: post.description,
    image: post.image,
    type: 'article',
    publishedTime: post.publishedAt,
    modifiedTime: post.updatedAt,
    authors: post.authorIds.flatMap((id) => authors.filter((author) => author.id === id).map((author) => author.name)),
  });
}

/**
 * One post: breadcrumbs, the header, the body beside its table of contents and the newsletter signup, share links,
 * related posts and the Article data, under a reading progress bar; with `authorBox` the authors after the share
 * links, with `pager` the newer and the older post at the end. A post's `lang` marks its own text (title,
 * description, picture, contents, body), never the page's labels. A missing, draft or scheduled slug calls
 * notFound(). Server component; src/app/blog/[slug]/page.tsx renders it with LOCALE.
 */
export async function PostPage({
  locale,
  slug,
  blog = defaultBlog,
  pager = SWITCHES.pager ?? false,
  authorBox = SWITCHES.authorBox ?? false,
}: PostPageProps) {
  const loaded = await blog.getPost(slug);
  if (!loaded) notFound();
  const { post, Content, headings } = loaded;
  const [posts, authors, categories] = await Promise.all([blog.getPosts(), blog.getAuthors(), blog.getCategories()]);
  const t = BLOG_TEXT[locale];
  const l = LABELS[locale];
  const site = { ...SITE, url: siteUrl() };
  const category = categories.find((c) => c.id === post.category);
  const byline = post.authorIds.flatMap((id) => authors.filter((author) => author.id === id));
  const related = relatedPosts(post, posts);
  const toc = headings.length >= 2;
  const { newer, older } = postNeighbours(posts, post.slug);
  const trail = [
    { href: '/', label: t.post.home },
    { href: paths.index(), label: t.post.blog },
    ...(category ? [{ href: paths.category(category.id), label: category.name }] : []),
    { href: paths.post(post.slug), label: post.title },
  ];
  // The author names joined for the locale ("A, B and C"), each name a link to its author page.
  let nextAuthor = 0;
  const names = new Intl.ListFormat(locale, { type: 'conjunction' })
    .formatToParts(byline.map((author) => author.name))
    .map((part, i) => {
      if (part.type === 'literal') return part.value;
      const author = byline[nextAuthor++];
      return author ? (
        <Link key={`${author.id}-${i}`} href={paths.author(author.id)} className={AUTHOR_LINK}>
          {author.name}
        </Link>
      ) : null;
    });

  return (
    <>
      <ReadingProgress targetId="post-body" />
      <main id="main" tabIndex={-1} className="mx-auto box-border w-full max-w-6xl px-4 py-10 text-oc-ink outline-none wrap-break-word sm:px-6">
        <Breadcrumbs items={trail} baseUrl={site.url} labels={l.trail} LinkComponent={Link} />

        <header className="mt-8 max-w-3xl">
          {category ? (
            <p className="m-0 text-xs font-semibold uppercase tracking-wide text-oc-ink-muted">{category.name}</p>
          ) : null}
          <h1 lang={post.lang} className="m-0 mt-2 text-4xl font-bold leading-tight font-oc-heading">{post.title}</h1>
          <p lang={post.lang} className="m-0 mt-4 text-lg leading-relaxed text-oc-ink-body">{post.description}</p>
          <p className="m-0 mt-5 text-sm leading-relaxed text-oc-ink-muted">
            {t.post.published} <time dateTime={post.publishedAt}>{formatPostDate(post.publishedAt, locale)}</time>
            {post.updatedAt ? (
              <>
                <span aria-hidden="true"> · </span>
                {t.post.updated} <time dateTime={post.updatedAt}>{formatPostDate(post.updatedAt, locale)}</time>
              </>
            ) : null}
            <span aria-hidden="true"> · </span>
            {l.card.minutes(post.readingMinutes)}
            {byline.length ? (
              <>
                <span aria-hidden="true"> · </span>
                {l.card.by} {names}
              </>
            ) : null}
          </p>
          {post.source ? (
            <p className="m-0 mt-2 text-sm leading-relaxed text-oc-ink-muted">
              <a href={post.source.url} rel="noopener noreferrer" className={AUTHOR_LINK}>
                {t.post.firstPublished(post.source.name)}
              </a>
            </p>
          ) : null}
        </header>

        {post.image ? (
          // A plain img: the post's own picture from public/, sized by its front matter.
          <img
            lang={post.lang}
            src={post.image.src}
            alt={post.image.alt}
            width={post.image.width}
            height={post.image.height}
            className="m-0 mt-8 block h-auto w-full max-w-3xl rounded-oc-lg"
          />
        ) : null}

        <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_15rem]">
          <aside className={toc ? ASIDE : ASIDE_WIDE_ONLY}>
            {toc ? <TableOfContents headings={headings} label={t.post.contents} lang={post.lang} /> : null}
            <NewsletterCta
              content={t.newsletter}
              action={subscribeAction}
              layout="sticky"
              labels={l.newsletter}
              LinkComponent={Link}
              className={toc ? 'mt-8 hidden lg:block' : 'hidden lg:block'}
            />
          </aside>
          <article id="post-body" lang={post.lang} className="min-w-0 max-w-3xl lg:col-start-1 lg:row-start-1">
            <Content components={MDX} />
          </article>
        </div>

        <ShareButtons
          url={absoluteUrl(paths.post(post.slug), site.url)}
          title={post.title}
          labels={l.share}
          className="mt-12 max-w-3xl border-t border-oc-line pt-8"
        />

        {authorBox ? (
          <AuthorBox authors={byline} labels={t.post} paths={paths} LinkComponent={Link} className="mt-12" />
        ) : null}

        {related.length ? (
          <section aria-labelledby="post-page-related" className="mt-16">
            <h2 id="post-page-related" className="m-0 text-2xl font-bold font-oc-heading">
              {t.post.related}
            </h2>
            <ul className="m-0 mt-6 grid list-none grid-cols-1 gap-6 p-0 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((other) => (
                <li key={other.slug} className="m-0 min-w-0 p-0">
                  <BlogCard
                    post={other}
                    href={paths.post(other.slug)}
                    authors={authors}
                    category={categories.find((c) => c.id === other.category)}
                    locale={locale}
                    headingLevel={3}
                    labels={l.card}
                    LinkComponent={Link}
                    className="h-full"
                  />
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {pager && (newer || older) ? (
          // Older first, newer after it: a timeline read from the start. Each link names its label and the title.
          <nav aria-label={t.post.pager} className="mt-16 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {older ? (
              <Link href={paths.post(older.slug)} className={PAGER_LINK}>
                <span className="text-xs font-semibold uppercase tracking-wide text-oc-ink-muted">
                  {t.post.older}
                </span>{' '}
                <span lang={older.lang} className="text-base font-semibold leading-snug font-oc-heading">
                  {older.title}
                </span>
              </Link>
            ) : null}
            {newer ? (
              <Link href={paths.post(newer.slug)} className={`${PAGER_LINK} sm:col-start-2 sm:text-end`}>
                <span className="text-xs font-semibold uppercase tracking-wide text-oc-ink-muted">
                  {t.post.newer}
                </span>{' '}
                <span lang={newer.lang} className="text-base font-semibold leading-snug font-oc-heading">
                  {newer.title}
                </span>
              </Link>
            ) : null}
          </nav>
        ) : null}

        <JsonLd data={articleJsonLd(post, { url: paths.post(post.slug), site, authors })} />
      </main>
    </>
  );
}
