import Link from 'next/link';
import { redirect } from 'next/navigation';
import { previewPost, savePost, signOut, uploadImage } from '../_admin/actions';
import { loadPeople } from '../_admin/blog-files';
import { readConfig } from '../_admin/config';
import { newPostValues } from '../_admin/form-values';
import { currentEditor } from '../_admin/guard';
import { MAX_IMAGE_BYTES } from '../_admin/images';
import { storeFor } from '../_admin/store-for';
import { AdminFrame } from '../_ui/admin-frame';
import { PostScreen, ProblemScreen, adminLabels } from '../_ui/screens';
import { ADMIN, LOCALE } from '../content';

/** Today (UTC) for a new post's date: a server component renders once per request. */
const today = () => new Date().toISOString().slice(0, 10);

export default async function Page() {
  const config = readConfig();
  if (!config.ok || !(await currentEditor())) redirect(`${ADMIN.base}/sign-in`);
  const store = storeFor(config);
  const labels = adminLabels(LOCALE);
  let people;
  try {
    people = await Promise.all([loadPeople(store, 'authors'), loadPeople(store, 'categories')]);
  } catch (error) {
    return (
      <AdminFrame siteName={ADMIN.siteName} base={ADMIN.base} current="posts" signOut={signOut} labels={labels} LinkComponent={Link}>
        <ProblemScreen title={labels.newTitle} message={error instanceof Error ? error.message : String(error)} />
      </AdminFrame>
    );
  }
  const [authors, categories] = people;
  return (
    <AdminFrame siteName={ADMIN.siteName} base={ADMIN.base} current="posts" signOut={signOut} labels={labels} LinkComponent={Link}>
      <PostScreen
        mode="new"
        values={newPostValues(today())}
        version=""
        authors={authors.rows}
        categories={categories.rows}
        base={ADMIN.base}
        save={savePost}
        preview={previewPost}
        upload={uploadImage}
        maxImageBytes={MAX_IMAGE_BYTES}
        locale={LOCALE}
        LinkComponent={Link}
      />
    </AdminFrame>
  );
}
