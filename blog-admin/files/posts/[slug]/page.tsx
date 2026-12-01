import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { previewPost, savePost, signOut, uploadImage } from '../../_admin/actions';
import { liveOf, loadPeople, loadPost } from '../../_admin/blog-files';
import { readConfig } from '../../_admin/config';
import { valuesOf } from '../../_admin/form-values';
import { currentEditor } from '../../_admin/guard';
import { MAX_IMAGE_BYTES } from '../../_admin/images';
import { slugError } from '../../_admin/post-file';
import { storeFor } from '../../_admin/store-for';
import { AdminFrame } from '../../_ui/admin-frame';
import { fill } from '../../_ui/fill';
import { PostScreen, ProblemScreen, adminLabels } from '../../_ui/screens';
import { ADMIN, LOCALE } from '../../content';

/** The time of this request: a server component renders once per request. */
const requestTime = () => Date.now();

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ saved?: string | string[]; hook?: string | string[] }>;
}) {
  const config = readConfig();
  if (!config.ok || !(await currentEditor())) redirect(`${ADMIN.base}/sign-in`);
  const { slug } = await params;
  if (slugError(slug)) notFound();
  const store = storeFor(config);
  const labels = adminLabels(LOCALE);
  const frame = { siteName: ADMIN.siteName, base: ADMIN.base, current: 'posts' as const, signOut, labels, LinkComponent: Link };
  let loaded;
  try {
    loaded = await Promise.all([loadPost(store, slug), loadPeople(store, 'authors'), loadPeople(store, 'categories')]);
  } catch (error) {
    return (
      <AdminFrame {...frame}>
        <ProblemScreen title={labels.editTitle} message={error instanceof Error ? error.message : String(error)} />
      </AdminFrame>
    );
  }
  const [post, authors, categories] = loaded;
  if (post.status === 'missing') notFound();
  if (post.status === 'broken') {
    return (
      <AdminFrame {...frame}>
        <ProblemScreen title={labels.editTitle} message={fill(labels.brokenPost, { message: post.message })}>
          <p className="m-0 mt-6">
            <Link href={`${ADMIN.base}/posts/${slug}/delete`} className="text-[var(--oc-ink,oklch(20.5%_0_none))] underline underline-offset-2">
              {labels.deletePost}
            </Link>
          </p>
        </ProblemScreen>
      </AdminFrame>
    );
  }
  const query = await searchParams;
  const opened =
    query.saved === '1'
      ? { live: liveOf(post.input, requestTime()), publishedAt: post.input.publishedAt, hook: query.hook === 'failed' ? ('failed' as const) : ('ok' as const) }
      : undefined;
  return (
    <AdminFrame {...frame}>
      <PostScreen
        mode="edit"
        values={valuesOf(post.input)}
        version={post.version}
        authors={authors.rows}
        categories={categories.rows}
        base={ADMIN.base}
        save={savePost}
        preview={previewPost}
        upload={uploadImage}
        maxImageBytes={MAX_IMAGE_BYTES}
        opened={opened}
        locale={LOCALE}
        LinkComponent={Link}
      />
    </AdminFrame>
  );
}
