# Admin auth

The sign-in logic of an admin, with its tests. Who may sign in is a setting, `ADMIN_USERS`; a person signs in with a password
checked against a scrypt hash, and gets a signed session cookie. Attempts are limited, also when guesses arrive in parallel.
After signing in, the person returns to the admin page they asked for and never to another site. Until the settings are there,
the admin stays closed: there is no default user, password or secret.

It is logic only. The page is `admin-sign-in`, the admin is `admin-kit`; this template imports neither, and the wiring below
joins the three. The starter `starter-admin-panel` is wired this way.

```sh
npx @trinity369/use admin-kit admin-sign-in admin-auth
```

It installs into `lib/admin-auth` (`src/lib/admin-auth` in a project with `src/`). The examples import it as
`@/lib/admin-auth/…`.

## What it holds

| File | What it decides |
|---|---|
| `config.ts` | reads `ADMIN_USERS` and `ADMIN_SESSION_SECRET`; anything missing or malformed keeps the admin closed |
| `password.ts` | scrypt hashes (N 2^17, r 8, p 1) and their check; an unknown email costs the same work as a wrong password; at most two checks at once, 64 waiting, the rest answered "busy" |
| `throttle.ts`, `attempt.ts` | the attempt limits, and the sign-in's sequence: count first, then check |
| `session.ts` | the session cookie: signed, twelve hours, tied to the person's role and password hash |
| `redirect.ts`, `paths.ts` | the way back after signing in (a path of the admin, nothing else); `/admin` and `/sign-in` |
| `setup.ts`, `start.ts`, `state.ts` | what the sign-in page starts with, and every state it can be in |
| `next/` | the Next.js side: the sign-in page's start, its two server functions, who is signed in, the way to the sign-in page |
| `hash-password.mjs` | makes the line for one person, asking for the password without showing it |
| `*.test.ts` | the rules above, as tests that run in your project |

## Wiring it

Each block is a whole file of yours, named in its first line. The paths are those of a project without `src/`.

**1. The settings and your roles.** The sign-in refuses a person whose role your admin does not have, so it needs the ids of your
roles: the `roles` of `components/admin/modules.ts`. Keep them in a list of their own here (or in a file that both import): the
sign-in must not load the modules.

```ts
// lib/admin-access.ts
import { readConfig, type AuthConfig } from '@/lib/admin-auth/config';

// The ids of the roles in components/admin/modules.ts.
const ROLE_IDS = ['owner'];

let last: { key: string; config: AuthConfig } | null = null;

/** The sign-in's settings, read from this server's environment, and read again when they change. */
export function getConfig(): AuthConfig {
  const key = `${process.env.ADMIN_USERS ?? ''}\n${process.env.ADMIN_SESSION_SECRET ?? ''}`;
  if (last?.key !== key) last = { key, config: readConfig(process.env, ROLE_IDS) };
  return last.config;
}
```

**2. The sign-in's two server functions.** Anyone on the internet can call what this file exports, with anything: these two
check everything themselves.

```ts
// app/sign-in/actions.ts
'use server';

import type { SignInState } from '@/components/admin/sign-in/sign-in-state';
import { getConfig } from '@/lib/admin-access';
import { signInActions } from '@/lib/admin-auth/next/sign-in';

const door = signInActions(getConfig);

export async function signIn(previous: SignInState, form: FormData): Promise<SignInState> {
  return door.signIn(previous, form);
}

export async function signOut(): Promise<void> {
  return door.signOut();
}
```

**3. The sign-in page.** `name` is your admin's name; `support` says whom to ask.

```tsx
// app/sign-in/page.tsx
import { SignIn } from '@/components/admin/sign-in/sign-in';
import { getConfig } from '@/lib/admin-access';
import { signInPage } from '@/lib/admin-auth/next/sign-in';
import { signIn } from './actions';

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function Page({ searchParams }: Props) {
  const { next, state } = await signInPage(getConfig, searchParams);
  return <SignIn name="Admin" signIn={signIn} next={next} state={state} support="No access? Ask the person who set this admin up." />;
}
```

**4. Who is asking.** `conduct.mjs init` wrote this file returning `null`; the admin's page and its server functions ask it on every
request.

```ts
// app/admin/user.ts
import type { AdminUser } from '@/components/admin/kit/admin-types';
import { getConfig } from '@/lib/admin-access';
import { signedIn } from '@/lib/admin-auth/next/admin';

export async function getUser(): Promise<AdminUser | null> {
  const person = await signedIn(getConfig);
  return person ? { id: person.email, name: person.email, email: person.email, role: person.role } : null;
}
```

**5. The admin's page sends whoever is not signed in to the sign-in page,** which brings them back to the page they asked for, and
the admin's menu gets "Sign out". Both files were written by `conduct.mjs init`; these are them with the two changes.

```tsx
// app/admin/[[...path]]/page.tsx
import type { Metadata } from 'next';
import { NextAdminPage, type AdminRouteProps } from '@/components/admin/kit/hosts/next/page';
import { admin } from '@/components/admin/modules';
import { getConfig } from '@/lib/admin-access';
import { sendToSignIn } from '@/lib/admin-auth/next/admin';
import { AdminClient } from '../admin-client';
import { getUser } from '../user';

export const metadata: Metadata = { title: 'Admin', robots: { index: false, follow: false } };

export default async function Page({ params, searchParams }: AdminRouteProps) {
  const user = await getUser();
  if (!user) return sendToSignIn(getConfig, { params, searchParams });
  return <NextAdminPage admin={admin} user={user} params={params} searchParams={searchParams} client={AdminClient} />;
}
```

```tsx
// app/admin/admin-client.tsx
'use client';

import { signOut } from '@/app/sign-in/actions';
import { NextAdmin, type NextAdminClientProps } from '@/components/admin/kit/hosts/next/client';
import { run, search } from './actions';

export function AdminClient(props: NextAdminClientProps) {
  return <NextAdmin {...props} run={run} search={search} layout="sidebar" signOut={() => void signOut()} />;
}
```

**6. The command that makes a person's line,** in the `scripts` of `package.json`:
`"hash-password": "node lib/admin-auth/hash-password.mjs"` (in a project with `src/`: `node src/lib/admin-auth/hash-password.mjs`).
Until it is there, the sign-in page's `pnpm hash-password …` has nothing to run.

## `ADMIN_USERS` and the secret

Both go in `.env.local` (never in git), or in the server's environment:

```sh
pnpm hash-password you@example.com owner    # asks for the password without showing it, prints the whole entry
openssl rand -base64 32                     # a secret
```

```sh
ADMIN_USERS=you@example.com:owner:scrypt:131072:8:1:...
ADMIN_SESSION_SECRET=...
```

- `ADMIN_USERS`: one entry per person, `email:role:hash`, entries separated by commas. The role is one of your role ids. The
  password itself is never written anywhere: from a pipe, `printf '%s' "$PASSWORD" | pnpm hash-password you@example.com owner`.
- `ADMIN_SESSION_SECRET`: 32 characters or more. Changing it signs everyone out.
- In development, the sign-in page lists what is missing and the command that makes it. In production it only says that sign-in
  is not set up: a stranger learns nothing about the server from it.
- A session ends after twelve hours, when the person leaves `ADMIN_USERS`, or when their role or their password changes. The
  cookie is `HttpOnly`, `SameSite=Strict`, `Secure` in production, and sent only to `/admin`. So a link to the admin followed from
  another site (a mail, say) asks you to sign in again.
- The admin lives at `/admin` and the sign-in at `/sign-in` (`paths.ts`); the cookie goes nowhere else.

## The limits

A wrong email and a wrong password get the same answer and cost the same work. Over fifteen minutes there are at most:
- five attempts at one email from one address;
- thirty at one email from anywhere;
- twenty from one address at any emails.

An attempt is counted before its password is checked, so guesses sent in parallel are held to the same limits, and a right password
is not counted at all. A stranger guessing at a colleague's email uses up only their own five.

The address is the last `X-Forwarded-For` entry (the one your nearest proxy wrote), else `X-Real-IP`. Without a proxy that sets
it, a client can forge it, which escapes the address's own count but never the email's.

**One process, one count.** The counts live in the memory of the server process (bounded against made-up emails). Behind several
instances each keeps its own counts, so the limits hold per instance. A count shared between instances is not part of this
version.

## Your own people

`ADMIN_USERS` is the list of who may sign in, and the only one. This version reads no table of people. When yours live in one,
two ends must change together so that they cannot disagree:

- `getUser()` looks the person up by the id the cookie names, and takes the role and whether they are active from the same row.
  It returns `null` for anyone who is not active; access then ends on the next request.
- The sign-in reads the hashes from the same table. `attemptSignIn` (`attempt.ts`, through the configuration's `users`) and
  `readSession` (`session.ts`) take the people as a map of `{ email, role, hash }` by email. `getConfig` is synchronous, so the
  helpers in `next/` cannot wait for a query: either keep that map loaded from your table (and fresh), or call `attemptSignIn`
  and `readSession` from server functions of your own, which can await the query, and keep the cookie's flags from
  `cookieOptions` (`session.ts`) and the return path from `safeNext` (`redirect.ts`).

Not in this version: people in a table, a second step (a code, a passkey), password reset, invitations.

## Tests

The `*.test.ts` files run with your other tests (`vitest run`; each says `@vitest-environment node`, so a project whose tests run in
a browser environment runs these on the server's). They are the rules above: change one, and a test says which.
