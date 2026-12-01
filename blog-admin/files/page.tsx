import Link from 'next/link';
import { redirect } from 'next/navigation';
import { signOut } from './_admin/actions';
import { loadPeople, loadPosts, type PostState } from './_admin/blog-files';
import { readConfig } from './_admin/config';
import { currentEditor } from './_admin/guard';
import { storeFor } from './_admin/store-for';
import { AdminFrame } from './_ui/admin-frame';
import { PostsScreen, adminLabels } from './_ui/screens';
import { ADMIN, LOCALE } from './content';

const STATES: PostState[] = ['published', 'scheduled', 'draft'];
const NONE = { rows: [], version: null };
/** The time of this request: a server component renders once per request. */
const requestTime = () => Date.now();

export default async function Page({ searchParams }: { searchParams: Promise<{ state?: string | string[]; deleted?: string | string[] }> }) {
  const config = readConfig();
  if (!config.ok || !(await currentEditor())) redirect(`${ADMIN.base}/sign-in`);
  const store = storeFor(config);
  const [posts, authors, categories, query] = await Promise.all([
    loadPosts(store, requestTime()),
    loadPeople(store, 'authors').catch(() => NONE),
    loadPeople(store, 'categories').catch(() => NONE),
    searchParams,
  ]);
  return (
    <AdminFrame siteName={ADMIN.siteName} base={ADMIN.base} current="posts" signOut={signOut} labels={adminLabels(LOCALE)} LinkComponent={Link}>
      <PostsScreen
        rows={posts.rows}
        broken={posts.broken}
        state={STATES.find((state) => state === query.state)}
        authors={authors.rows}
        categories={categories.rows}
        deleted={query.deleted === '1'}
        base={ADMIN.base}
        locale={LOCALE}
        LinkComponent={Link}
      />
    </AdminFrame>
  );
}
