import { redirect } from 'next/navigation';
import { ADMIN_PATH } from '@/auth/paths';

// The front page is the admin; the admin sends anyone who is not signed in to /sign-in.
export default function Page() {
  redirect(ADMIN_PATH);
}
