# Login form

A sign-in screen that looks like your site: a title, email and password, and below them, when you give them, an "email me a
link" button and other providers. It says one thing at a time: every answer your action can give is drawn in words (wrong,
too many attempts, too many people, not available, session ended, signed out, and a code step). The form posts to a server
action, so it works before hydration and without JavaScript, and nothing of the form ever appears in the address. Three
layouts: a `card`, a `split` with a picture or a quote, and a `minimal` form without its frame.

It draws and asks. It does not sign anyone in: your action does (below), and it is the part that matters.

## From 1.x

2.0.0 is a rewrite with a new API; 1.0.0's code is not kept.

- **No more shadcn/ui and no four packages.** It needs React, Next and Tailwind, nothing else.
- **No logos ship.** A provider is a name and an icon slot you fill; the button says `Continue with {name}`.
- **It reads your design tokens** (Brand, below) instead of its own colours, and has three layouts.
- **It works without JavaScript.** 1.0.0 sent nothing until its scripts had loaded.
- **There is no "Remember me" box.** How long a session lasts is your action's decision (the sample sets twelve hours).
- **A preview.** Every layout and every state can be looked at on open-context.com before it is installed.

## Usage

### 1. Your server action

The action is the sign-in. This one is real code and the file the proof runs: it answers the same for an unknown email and
a wrong password and does the same work for both, counts the attempt *before* it checks the password (so parallel guesses
cannot all get through), limits a guesser by email as well as by address, refuses a `returnTo` that is not a path of your site, sets a cookie scripts cannot read, and never
trusts `previous` (without JavaScript it travels through the visitor's browser). Save it as `app/sign-in/actions.ts`, then put your own
accounts behind the three functions it imports.

```ts readme-action.ts
'use server';

import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import type { LoginState } from '@/components/auth-login-form/login';
import { returnPath } from '@/components/auth-login-form/return-path';
import { checkPassword, findAccount, sessionSecret, startSession } from './accounts';

// Sign-in attempts, counted in this server's memory (one instance; behind several, count in your database or cache).
// An attempt is counted when it is reserved, before the slow password check, and given back only when the password was
// right: guesses that arrive while the first is still being checked cannot all get through.
const WINDOW = 15 * 60 * 1000;
// One email from one address; one email from anywhere (a guesser with many addresses); one address for any email.
const LIMITS = { pair: 5, email: 30, address: 20 };
const MAX_KEYS = 30_000;
const attempts = new Map<string, number[]>();
let checking = 0; // password checks under way; each holds 128 MiB for a moment
const MAX_CHECKING = 4;

const recent = (key: string, now: number) => (attempts.get(key) ?? []).filter((at) => now - at < WINDOW);
const limitOf = (key: string) => LIMITS[key.slice(0, key.indexOf(':')) as keyof typeof LIMITS];

function count(key: string, now: number) {
  const held = [...recent(key, now), now];
  attempts.delete(key); // set last again: the map stays in the order of last use
  attempts.set(key, held);
  // Full: forget the oldest keys that hold nobody back. Made-up emails can neither fill the memory nor free a key at its limit.
  for (const other of attempts.keys()) {
    if (attempts.size <= MAX_KEYS) return;
    if (other !== key && recent(other, now).length < limitOf(other)) attempts.delete(other);
  }
}

function reserve(email: string, address: string, now: number): { release: () => void } | { wait: number } {
  const keys = [`pair:${email}\n${address}`, `email:${email}`, `address:${address}`];
  for (const key of keys) {
    const held = recent(key, now);
    if (held.length >= limitOf(key)) return { wait: Math.ceil((Math.min(...held) + WINDOW - now) / 60_000) };
  }
  for (const key of keys) count(key, now);
  return {
    release() {
      for (const key of keys) {
        const held = attempts.get(key) ?? [];
        const mine = held.indexOf(now);
        if (mine >= 0) held.splice(mine, 1);
        if (held.length === 0) attempts.delete(key);
      }
    },
  };
}

/**
 * The visitor's address: the last entry of X-Forwarded-For, the one your own proxy wrote. The entries before it come from
 * the visitor and can say anything. Behind two proxies of your own, take the one before the last.
 */
async function visitorAddress(): Promise<string> {
  const entries = ((await headers()).get('x-forwarded-for') ?? '').split(',').map((entry) => entry.trim()).filter(Boolean);
  return (entries.at(-1) ?? 'unknown').slice(0, 64);
}

/**
 * The sign-in. `previous` is never read: without JavaScript it travels through the visitor's browser, so it is theirs.
 * An unknown email and a wrong password get the same answer and cost the same work.
 */
export async function signIn(_previous: LoginState, form: FormData): Promise<LoginState> {
  const typed = String(form.get('email') ?? '').trim().slice(0, 254);
  const email = typed.toLowerCase();
  const attempt = String(form.get('password') ?? '').slice(0, 1024);
  const address = await visitorAddress();
  const now = Date.now();

  const reservation = reserve(email, address, now);
  if ('wait' in reservation) return { status: 'throttled', email: typed, minutes: reservation.wait };
  if (checking >= MAX_CHECKING) {
    reservation.release(); // nothing was checked, so nobody has guessed
    return { status: 'busy', email: typed };
  }

  checking += 1;
  let account;
  let right: boolean;
  try {
    sessionSecret(); // throws when it is not set
    account = await findAccount(email);
    right = await checkPassword(attempt, account);
  } catch (error) {
    reservation.release();
    console.error('sign-in: nothing could be checked', error);
    return { status: 'unavailable', email: typed };
  } finally {
    checking -= 1;
  }
  if (!right || !account) return { status: 'wrong', email: typed };

  reservation.release();
  const session = startSession(account, now);
  (await cookies()).set({ name: 'session', value: session.value, httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: session.maxAge });
  redirect(returnPath(form.get('returnTo'), '/'));
}
```

Your accounts are the part you replace: `app/sign-in/accounts.ts`. This stand-in keeps them in memory so the sample runs; it needs `SESSION_SECRET`
(32 random characters or more) in the environment:

```ts accounts.ts
import { createHmac, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

// What a check costs: the floor OWASP names for scrypt. Node's own default is eight times cheaper to guess against.
export const COST = { N: 131072, r: 8, p: 1, maxmem: 256 * 1024 * 1024 };
const derive = (secret: string, salt: Buffer) =>
  new Promise<Buffer>((resolve, reject) => scrypt(secret, salt, 32, COST, (error, hash) => (error ? reject(error) : resolve(hash))));

export type Account = { id: string; salt: Buffer; hash: Buffer };

// Your accounts. This stand-in keeps them in memory so the sample runs; replace `findAccount` and `register` with your
// database (store the salt and the hash, never the password).
const accounts = new Map<string, Account>();
const DUMMY: Account = { id: '', salt: randomBytes(16), hash: randomBytes(32) };
const key = (email: string) => email.trim().toLowerCase();

export async function register(email: string, secret: string): Promise<void> {
  const salt = randomBytes(16);
  accounts.set(key(email), { id: key(email), salt, hash: await derive(secret, salt) });
}

/** The account for an email, or undefined. Throw when the store cannot be reached: the form then says "not available". */
export async function findAccount(email: string): Promise<Account | undefined> {
  return accounts.get(key(email));
}

/**
 * Whether the password is right. With no account it checks against a dummy hash and answers false, so an unknown email
 * costs the same work as a wrong password.
 */
export async function checkPassword(attempt: string, account: Account | undefined): Promise<boolean> {
  const target = account ?? DUMMY;
  const same = timingSafeEqual(await derive(attempt, target.salt), target.hash);
  return same && account !== undefined;
}

/** What the sessions are signed with. The action asks for it first, so a missing one is not found out by a right password. */
export function sessionSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error('SESSION_SECRET must be set to 32 random characters or more');
  return secret;
}

/** The session cookie's value: who, until when, and a signature only your server can make. */
export function startSession(account: Account, now = Date.now()): { value: string; maxAge: number } {
  const maxAge = 60 * 60 * 12;
  const payload = Buffer.from(JSON.stringify({ id: account.id, until: now + maxAge * 1000 })).toString('base64url');
  return { value: `${payload}.${createHmac('sha256', sessionSecret()).update(payload).digest('base64url')}`, maxAge };
}
```

Replace `findAccount` with a lookup in your database (throw when it cannot be reached: the form then says "not available"
and the attempt is given back; give the lookup a time limit, because only four checks run at once), keep `checkPassword` doing the same work for an unknown email, and have `startSession`
make whatever your site reads as a session.

**Before you go live, three things about the limits:**

- **Your proxy must set `X-Forwarded-For`.** The action counts the last entry, the one your proxy wrote. Where no proxy sets it, Next
  puts in the address of whoever connects: behind a proxy that is the proxy itself, so all your visitors share one count, and twenty
  wrong passwords from anybody keep everybody out for a quarter of an hour. With no proxy at all a visitor can write the entry themselves, and only
  the limit per email holds.
- **Thirty wrong guesses at one email, from any number of addresses, keep its owner out too,** for up to a quarter of an hour. That is the price of stopping a
  guesser with many addresses; raise `LIMITS.email` if being kept out is worse for your visitors than being guessed at, or let the owner in another way (a link by email).
- **They are counted in this server's memory.** Behind several instances, count in your database or cache.

### 2. The screen

```tsx
import Link from 'next/link';
import { LoginForm } from '@/components/auth-login-form/login-form';
import { signIn } from '@/app/sign-in/actions';

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ next?: string; ended?: string }> }) {
  const { next, ended } = await searchParams;
  return (
    <main id="main" className="px-4 py-16">
      <LoginForm
        action={signIn}
        state={ended ? { status: 'ended' } : undefined}
        returnTo={next}
        forgot={{ href: '/forgot-password', label: 'Forgot your password?' }}
        signUp={{ href: '/sign-up', label: 'No account yet? Create one' }}
        LinkComponent={Link}
      />
    </main>
  );
}
```

`@/` is your project's own import alias (the project root, or `src/`); adjust the paths to where the files landed. The
page is yours: it draws the `main` and decides what `state` it starts with.

### The states

`state` is what the page starts with, and what your action answers (`LoginState`, in `login.ts`):

| `status` | When | What the visitor sees | Focus goes to |
|---|---|---|---|
| `idle` | a fresh page | the form | nowhere |
| `wrong` (`email`) | an unknown email or a wrong password: the same for both | "The email or the password is not right." The email is kept, the password is empty | the password field, which the message describes |
| `throttled` (`email`, `minutes?`) | too many attempts | "Try again in N minutes" (one minute; or "a few minutes" without `minutes`) | the message |
| `busy` (`email`) | too many checks at this moment; the attempt was given back | "Try again in a few seconds. This attempt does not count." | the message |
| `unavailable` (`email?`) | the accounts could not be reached; the password was not checked | "Sign-in is not available right now" | the message |
| `ended` | a session ran out (you pass it as the first state) | a notice above the form | nowhere (it is read in its turn) |
| `signed-out` | the visitor signed out | "You are signed out." | nowhere |
| `code` (`email`, `wrong?`) | a second step (drawn; see below) | its own title, the address, a code field | the code field |

Nothing in a state holds a password, and every state is plain data, so a submit without JavaScript comes back with it. A
refusal is an `alert` in a panel with an ink edge, told by its words and not by a colour; `ended` and `signed-out` are a
`status`. A second refusal in a row is said again, also when the words are the same and the focus is in the field already.

**The code step is prepared, not supported.** `{ status: 'code', email }` draws the step; what a code is, how it is sent and
checked is your action's (the form posts `code`, the `email` it was for and `returnTo`). There is no way back out of it other
than reloading the page.

### Layouts

| `layout` | Draws | Usage |
|---|---|---|
| `card` (default) | The title and the form in one framed card, centred, about 26 rem wide. | `<LoginForm layout="card" action={signIn} />` |
| `split` | The form beside `aside` (a picture, a quote, or the quote under the picture) from `md`, the form first on a phone. Without `aside` it draws the card, and `data-layout` says `card`. | `<LoginForm layout="split" aside={{ image }} action={signIn} />` |
| `minimal` | The form alone: no heading, no frame. The form is named by `labels.title` for screen readers. | `<LoginForm layout="minimal" action={signIn} />` |

The root carries `data-layout` with the layout it drew. The title is an `h1`; pass `headingLevel={2}` on a page that has one
already.

### Other ways to sign in

The form stands on top; a line with "or", the email link and the providers follow, then the sign-up line.

```tsx
<LoginForm
  action={signIn}
  emailLink={{ href: '/email-link', label: 'Email me a link' }}
  providers={[
    { id: 'example', label: 'Example ID', href: '/auth/example', icon: <ExampleMark /> },
    { id: 'other', label: 'Other ID', action: startOtherSignIn },
  ]}
  returnTo={next}
/>
```

A provider is a link (`href`) or a form of its own (`action`: a server action, or an address) that posts `provider` (its `id`)
and `returnTo`, so the browser does not ask for a password first. A link goes where it says and carries no `returnTo`: put the path into its
address yourself when the provider's start page takes one. `label` is the provider's name; the button says
`labels.continueWith` with it. `icon` is a slot (drawn `aria-hidden`): no logo ships. The buttons are outlined and equal; the
one filled button is the password's.

The three links, `forgot` (beside the password's label), `emailLink` and `signUp` (the last line), are `{ href, label }`, each
absent by default. They name the screens that follow later (password reset, a link by email, sign-up): those parts take the
same prop names.

## Brand

The form reads these design tokens (CSS custom properties of the Open Context token contract, version 1). Unset, each falls
back to the neutral value in brackets.

| Token | Used for | Without a design system |
|---|---|---|
| `--oc-surface` | the card, the fields, the outlined buttons | `#fff` |
| `--oc-surface-sunk` | the message panel, the picture's ground in `split`, an outlined button under the pointer | `oklch(97% 0 none)` |
| `--oc-line` | the card's border | `oklch(92.2% 0 none)` |
| `--oc-line-strong` | the borders of fields, panels and outlined buttons, the hairline beside "or" | `oklch(87% 0 none)` |
| `--oc-ink` | the title, labels, field text, the message and its edge, the links | `oklch(20.5% 0 none)` |
| `--oc-ink-body` | the line under the code step's title | `oklch(37.1% 0 none)` |
| `--oc-ink-muted` | "or", a quote's role | `oklch(43.9% 0 none)` |
| `--oc-brand`, `--oc-brand-hover`, `--oc-on-brand` | the one filled button and its label | `oklch(20.5% 0 none)`, `oklch(37.1% 0 none)`, `#fff` |
| `--oc-focus` | the focus ring | `oklch(20.5% 0 none)` |
| `--oc-radius` | fields and buttons (1.5 ×), the card (2 ×) | `0.25rem` |
| `--oc-font-heading`, `--oc-font-body` | the title and the quote; everything else | the page's font |

The contract has no red, and the form invents none: a refusal is told by its words and by the ink edge of its panel. To set the
tokens from a claude.ai design system, use the `design-tokens` template and the `design-system-seed` skill; by hand, declare
them once in your global stylesheet, e.g. `:root { --oc-brand: #0b5cad; --oc-on-brand: #fff; }`.

## Props

| Prop | |
|---|---|
| `action` | your server action (`LoginAction`) |
| `state` | `LoginState`, what the page starts with (default `idle`) |
| `layout` | `card` (default), `split` or `minimal` |
| `aside` | `{ image?: ImageRef; quote?: { quote, name, role? } }`, for `split` |
| `providers` | `LoginProvider[]`: `{ id, label, icon?, href?, action? }` |
| `forgot`, `emailLink`, `signUp` | `{ href, label }`, each absent by default |
| `returnTo` | where to go after signing in; posted as `returnTo` (check it with `returnPath`) |
| `headingLevel` | `1` (default) or `2` |
| `id` | the root's id |
| `labels` | `Partial<LoginLabels>` |
| `LinkComponent`, `ImageComponent` | see Next wiring below |
| `className` | added to the root |

`returnPath(asked, fallback = '/')` (in `return-path.ts`) is a small checked helper for the action: a path of this site, or the
fallback. Never another site (a double slash, a slash and a backslash, a full address), no control character, no dot segment
(plain or encoded), no two slashes in a row in the path. The fragment is dropped, and what is not ASCII is percent-encoded.

**Next wiring.** Links render through `LinkComponent` (a plain `a` by default; pass `next/link`'s `Link`); the aside's picture
through `ImageComponent` (a plain `img`; pass a two-line `next/image` wrapper: `({ alt, ...props }) => <Image alt={alt} {...props} />`).

## Labels

English by default. A German set (Sie-form) ships beside it:

```tsx
import { LOGIN_LABELS_DE } from '@/components/auth-login-form/labels.de';

<LoginForm action={signIn} labels={LOGIN_LABELS_DE} />
```

| Key | English | German |
|---|---|---|
| `title` | Sign in | Anmelden |
| `email` | Email | E-Mail |
| `passwordLabel` | Password | Passwort |
| `showPassword` | Show password | Passwort anzeigen |
| `signIn` / `signingIn` | Sign in / Signing in | Anmelden / Anmeldung läuft |
| `wrong` | The email or the password is not right. | Die E-Mail-Adresse oder das Passwort stimmt nicht. |
| `throttled` | Too many attempts. Try again in {minutes} minutes. | Zu viele Versuche. Versuchen Sie es in {minutes} Minuten noch einmal. |
| `throttledOne` | Too many attempts. Try again in one minute. | Zu viele Versuche. Versuchen Sie es in einer Minute noch einmal. |
| `throttledSoon` | Too many attempts. Wait a few minutes, then try again. | Zu viele Versuche. Warten Sie einige Minuten und versuchen Sie es dann noch einmal. |
| `busy` | Too many people are signing in at this moment. Try again in a few seconds. This attempt does not count. | Im Moment melden sich zu viele Personen an. Versuchen Sie es in einigen Sekunden noch einmal. Dieser Versuch zählt nicht. |
| `unavailable` | Sign-in is not available right now. Your password was not checked. Try again in a few minutes. | Die Anmeldung ist gerade nicht verfügbar. Ihr Passwort wurde nicht geprüft. Versuchen Sie es in einigen Minuten noch einmal. |
| `ended` | Your session has ended. Sign in again to go on. | Ihre Sitzung ist abgelaufen. Melden Sie sich wieder an, um fortzufahren. |
| `signedOut` | You are signed out. | Sie sind abgemeldet. |
| `or` | or | oder |
| `continueWith` | Continue with {name} | Mit {name} fortfahren |
| `codeTitle` / `codeLabel` | Enter your code / Code | Code eingeben / Code |
| `codeText` | One more step for {email}. | Noch ein Schritt für {email}. |
| `codeContinue` / `codeChecking` | Continue / Checking | Weiter / Wird geprüft |
| `codeWrong` | That code is not right, or it has expired. | Der Code stimmt nicht oder ist abgelaufen. |

The password label's key is `passwordLabel`, so that a secret scanner does not read the English default as a password.

## Keyboard and screen readers

- One `h1` (or `h2`) names the form (`aria-labelledby`); in `minimal` the form is named by `labels.title` (`aria-label`).
- Every field has a visible label above it, `autocomplete` (`username`, `current-password`, `one-time-code`) and a 44 px height with
  16 px text, so a phone does not zoom in.
- A refusal is a `role="alert"`; after `wrong` the focus goes to the password, described by the message, so a screen reader says
  it; after `throttled`, `busy` and `unavailable` to the message itself. `ended` and `signed-out` are `role="status"` and take no focus.
- **Show password** is an icon button inside the field, under one name (`aria-pressed` says which way it is). It appears only
  once the scripts run, without moving anything, and a submit hides the password again so it is never kept as plain text.
- While the answer is on its way the button reads "Signing in", keeps its width, and a second press (or Enter) sends nothing.

## Client islands

`login-fields.tsx`: the fields, the answers, the focus and the eye button (`useActionState` for the pending button and the
answer). The frame, the aside, the providers and the links render on the server.

## Notes

- The action runs on your server; the browser never talks to a provider through this form, so nothing is requested from another
  host on your page.
- Every colour is a design token (Brand), with every margin and box set on the element, so it looks the same with or without
  Tailwind's preflight.
- The email is kept after an answer and the password never is: the form is emptied of it on every answer.
- The frames break a word wider than themselves; a long label wraps inside its button, between words.
