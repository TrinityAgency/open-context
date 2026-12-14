import type { Metadata } from 'next';
import { connection } from 'next/server';
import { getConfig } from '@/auth/env';
import { reasonOf, safeNext } from '@/auth/redirect';
import { setupHelp } from '@/auth/setup';
import { startState } from '@/auth/start';
import { SignIn } from '@/components/admin/sign-in/sign-in';
import { signIn } from './actions';

export const metadata: Metadata = { title: 'Sign in' };

// The two things an owner changes first. The name is the heading of the door: use the `title` of modules.ts.
// The support line says whom to ask; there is no "Create account" and no "Forgot password" here.
const NAME = 'Admin';
const SUPPORT = 'No access? Ask the person who set this admin up.';

type Query = Record<string, string | string[] | undefined>;
type Props = { searchParams: Promise<Query> };
const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

export default async function Page({ searchParams }: Props) {
  await connection(); // the settings are read from the server's environment for each request, never at build time
  const query = await searchParams;
  const next = safeNext(first(query.next));
  const config = getConfig();
  const help = setupHelp(config, process.env.NODE_ENV !== 'production');
  const state = startState({ config, next, reason: reasonOf(first(query.reason)), help });
  // layout="split" puts the name and the support line on one side and the form on the other.
  return <SignIn name={NAME} signIn={signIn} next={next} state={state} support={SUPPORT} layout="card" />;
}
