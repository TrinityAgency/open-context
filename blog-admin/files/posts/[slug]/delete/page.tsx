import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { deletePost, signOut } from '../../../_admin/actions';
import { loadPost } from '../../../_admin/blog-files';
import { readConfig } from '../../../_admin/config';
import { currentEditor } from '../../../_admin/guard';
import { slugError } from '../../../_admin/post-file';
import { storeFor } from '../../../_admin/store-for';
import { AdminFrame } from '../../../_ui/admin-frame';
import { DeleteScreen, adminLabels } from '../../../_ui/screens';
import { ADMIN, LOCALE } from '../../../content';

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const config = readConfig();
  if (!config.ok || !(await currentEditor())) redirect(`${ADMIN.base}/sign-in`);
  const { slug } = await params;
  if (slugError(slug)) notFound();
  const post = await loadPost(storeFor(config), slug);
  if (post.status === 'missing') notFound();
  return (
    <AdminFrame siteName={ADMIN.siteName} base={ADMIN.base} current="posts" signOut={signOut} labels={adminLabels(LOCALE)} LinkComponent={Link}>
      <DeleteScreen
        slug={slug}
        title={post.status === 'ok' ? post.input.title : slug}
        version={post.version}
        base={ADMIN.base}
        remove={deletePost}
        locale={LOCALE}
        LinkComponent={Link}
      />
    </AdminFrame>
  );
}
