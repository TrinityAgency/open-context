import { cleanup, render, screen, within } from '@testing-library/react';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, afterEach, describe, expect, it } from 'vitest';
import { BLOG, BLOG_TEXT, paths } from '@/content/blog';
import { siteUrl } from '@/content/site';
import { createBlog } from '@/utils/blog-content/blog';
import { PostPage, postMetadata } from './post-page';

afterEach(cleanup);

// Every address comes from the site's own settings (paths, siteUrl()), so the test holds after the owner sets the
// domain, moves the blog or switches the pager and the author box on.
const own = (path: string) => new URL(path, siteUrl()).href;

// A blog of its own in a temp folder (the sample posts stay as they are): three posts, the middle one in English with
// a source that asks to be the canonical URL, the newest with a source that does not.
const folders: string[] = [];
afterAll(() => Promise.all(folders.map((dir) => rm(dir, { recursive: true, force: true }))));

const post = (title: string, publishedAt: string, extra: string[] = []) =>
  ['---', `title: ${title}`, `description: About ${title}.`, `publishedAt: ${publishedAt}`, 'authorIds: [ann]',
    'category: notes', ...extra, '---', '', '## One', '', 'Some words.', '', '## Two', '', 'More words.', ''].join('\n');

async function tempBlog() {
  const dir = await mkdtemp(join(tmpdir(), 'starter-post-page-'));
  folders.push(dir);
  await mkdir(join(dir, 'posts'));
  await writeFile(join(dir, 'authors.yaml'), '- id: ann\n  name: Ann Example\n  bio: Ann writes the notes.\n');
  await writeFile(join(dir, 'categories.yaml'), '- id: notes\n  name: Notes\n');
  await writeFile(join(dir, 'posts', 'p-oldest.mdx'), post('The oldest post', '2026-01-01'));
  await writeFile(
    join(dir, 'posts', 'p-middle.mdx'),
    post('The middle post', '2026-02-01', ['lang: en', 'source:', '  name: Sample Weekly', '  url: https://news.example.net/p-middle', '  canonical: true']),
  );
  await writeFile(
    join(dir, 'posts', 'p-newest.mdx'),
    post('The newest post', '2026-03-01', ['source:', '  name: Sample Weekly', '  url: https://news.example.net/p-newest']),
  );
  return createBlog({ dir, now: () => new Date('2026-06-01T00:00:00Z') });
}

const tagOf = (el: Element) => `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ''}`;

describe.each(['en', 'de'] as const)('PostPage (%s)', (locale) => {
  const t = BLOG_TEXT[locale].post;

  it('marks a post in another language on its own text only: title, description, contents and body', async () => {
    const blog = await tempBlog();
    const { container } = render(await PostPage({ locale, slug: 'p-middle', blog }));
    const tagged = [...container.querySelectorAll('main [lang]')];
    expect(tagged.map(tagOf)).toEqual(['h1', 'p', 'ol', 'article#post-body']);
    for (const el of tagged) expect(el).toHaveAttribute('lang', 'en');
    expect(container.querySelector('main header time')!.closest('[lang]')).toBeNull();
  });

  it('links where the post first appeared, in the page’s language', async () => {
    const blog = await tempBlog();
    render(await PostPage({ locale, slug: 'p-middle', blog }));
    const link = screen.getByRole('link', { name: t.firstPublished('Sample Weekly') });
    expect(link).toHaveAttribute('href', 'https://news.example.net/p-middle');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    expect(link.closest('[lang]')).toBeNull();
  });

  it('draws neither the pager nor the author box when both are off', async () => {
    const blog = await tempBlog();
    render(await PostPage({ locale, slug: 'p-middle', blog, pager: false, authorBox: false }));
    expect(screen.queryByRole('navigation', { name: t.pager })).toBeNull();
    expect(screen.queryByRole('heading', { name: t.writtenBy })).toBeNull();
  });

  it('follows BLOG’s switches when the page passes none', async () => {
    const blog = await tempBlog();
    render(await PostPage({ locale, slug: 'p-middle', blog }));
    expect(screen.queryAllByRole('navigation', { name: t.pager })).toHaveLength(BLOG.pager ? 1 : 0);
    expect(screen.queryAllByRole('heading', { name: t.writtenBy })).toHaveLength(BLOG.authorBox ? 1 : 0);
  });

  it('draws both when they are switched on: the older post first, the authors by name', async () => {
    const blog = await tempBlog();
    render(await PostPage({ locale, slug: 'p-middle', blog, pager: true, authorBox: true }));
    const nav = screen.getByRole('navigation', { name: t.pager });
    expect(within(nav).getAllByRole('link').map((a) => a.getAttribute('href'))).toEqual([paths.post('p-oldest'), paths.post('p-newest')]);
    expect(within(nav).getByRole('link', { name: `${t.older} The oldest post` })).toBeInTheDocument();
    const box = screen.getByRole('region', { name: t.writtenBy });
    expect(within(box).getByRole('link', { name: 'Ann Example' })).toHaveAttribute('href', paths.author('ann'));
  });
});

describe('postMetadata', () => {
  it('points the canonical URL at the source only when the post asks for it', async () => {
    const blog = await tempBlog();
    expect((await postMetadata({ slug: 'p-middle', blog })).alternates?.canonical).toBe('https://news.example.net/p-middle');
    expect((await postMetadata({ slug: 'p-newest', blog })).alternates?.canonical).toBe(own(paths.post('p-newest')));
    expect((await postMetadata({ slug: 'p-oldest', blog })).alternates?.canonical).toBe(own(paths.post('p-oldest')));
  });

  it('names the feeds again and gives nothing for a missing slug', async () => {
    const blog = await tempBlog();
    expect(Object.keys((await postMetadata({ slug: 'p-oldest', blog })).alternates?.types ?? {})).toEqual([
      'application/rss+xml',
      'application/atom+xml',
    ]);
    expect(await postMetadata({ slug: 'missing', blog })).toEqual({});
  });
});
