import type { Metadata } from 'next';
import { getConfig } from '@/access/env';
import { signInPage } from '@/auth/next/sign-in';
import { SignIn } from '@/components/admin/sign-in/sign-in';
import { signIn } from './actions';

export const metadata: Metadata = { title: 'Sign in' };

// The two things an owner changes first. The name is the heading of the door: use the `title` of modules.ts.
// The support line says whom to ask; there is no "Create account" and no "Forgot password" here.
const NAME = 'Admin';
const SUPPORT = 'No access? Ask the person who set this admin up.';

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function Page({ searchParams }: Props) {
  // Read for each request, never at build time: the page to go back to, and why you are here (in development, what is not set up).
  const { next, state } = await signInPage(getConfig, searchParams);
  // layout="split" puts the name and the support line on one side and the form on the other.
  return <SignIn name={NAME} signIn={signIn} next={next} state={state} support={SUPPORT} layout="card" />;
}
