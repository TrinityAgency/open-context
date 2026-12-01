import Link from 'next/link';
import { redirect } from 'next/navigation';
import { removePerson, savePerson, signOut } from '../_admin/actions';
import { loadPeople } from '../_admin/blog-files';
import { readConfig } from '../_admin/config';
import { currentEditor } from '../_admin/guard';
import { storeFor } from '../_admin/store-for';
import { AdminFrame } from '../_ui/admin-frame';
import { PeopleScreen, ProblemScreen, adminLabels } from '../_ui/screens';
import { ADMIN, LOCALE } from '../content';

export default async function Page() {
  const config = readConfig();
  if (!config.ok || !(await currentEditor())) redirect(`${ADMIN.base}/sign-in`);
  const store = storeFor(config);
  const labels = adminLabels(LOCALE);
  const frame = { siteName: ADMIN.siteName, base: ADMIN.base, current: 'people' as const, signOut, labels, LinkComponent: Link };
  let people;
  try {
    people = await Promise.all([loadPeople(store, 'authors'), loadPeople(store, 'categories')]);
  } catch (error) {
    return (
      <AdminFrame {...frame}>
        <ProblemScreen title={labels.peopleTitle} message={error instanceof Error ? error.message : String(error)} />
      </AdminFrame>
    );
  }
  const [authors, categories] = people;
  return (
    <AdminFrame {...frame}>
      <PeopleScreen
        authors={authors.rows}
        categories={categories.rows}
        versions={{ authors: authors.version ?? '', categories: categories.version ?? '' }}
        base={ADMIN.base}
        save={savePerson}
        remove={removePerson}
        locale={LOCALE}
      />
    </AdminFrame>
  );
}
