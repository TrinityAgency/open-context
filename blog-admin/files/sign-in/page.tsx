import { redirect } from 'next/navigation';
import { signIn } from '../_admin/actions';
import { readConfig } from '../_admin/config';
import { currentEditor } from '../_admin/guard';
import { AdminFrame } from '../_ui/admin-frame';
import { SignInScreen, adminLabels } from '../_ui/screens';
import { ADMIN, LOCALE } from '../content';

export default async function Page() {
  if (await currentEditor()) redirect(ADMIN.base);
  return (
    <AdminFrame siteName={ADMIN.siteName} base={ADMIN.base} labels={adminLabels(LOCALE)}>
      <SignInScreen configured={readConfig().ok} signIn={signIn} locale={LOCALE} />
    </AdminFrame>
  );
}
