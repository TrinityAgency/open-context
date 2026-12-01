import type { Metadata } from 'next';
import { PostPage, postMetadata } from '@/components/blog/post-page';
import { blog } from '@/content/blog';
import { LOCALE } from '@/content/locale';

type Props = { params: Promise<{ slug: string }> };

// Every visible post is built ahead; any other slug (a draft, a scheduled post, a typo) answers 404.
export const dynamicParams = false;

export async function generateStaticParams() {
  return (await blog.getPosts()).map((post) => ({ slug: post.slug }));
}

// The canonical URL is the post's own, or its source's when the front matter sets `source.canonical: true`.
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return postMetadata({ slug });
}

// One post. Its view: src/components/blog/post-page.tsx.
export default async function Page({ params }: Props) {
  const { slug } = await params;
  return <PostPage locale={LOCALE} slug={slug} />;
}
