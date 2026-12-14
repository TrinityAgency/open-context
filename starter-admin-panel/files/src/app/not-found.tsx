import Link from 'next/link';
import { ADMIN_PATH } from '@/auth/paths';

export default function NotFound() {
  return (
    <main id="main" className="adm grid min-h-dvh place-items-center p-6">
      <section className="grid max-w-sm gap-3 text-center">
        <h1 className="font-adm-heading text-xl text-adm-ink">Page not found</h1>
        <p>There is nothing at this address, or it is not yours to see.</p>
        <Link href={ADMIN_PATH} className="text-adm-brand-ink underline">Back to the admin</Link>
      </section>
    </main>
  );
}
