# Admin Panel Starter

An admin panel put together from modules: orders, customers, a calendar, stock, a pipeline, analytics, a team, an audit
trail and settings, with roles, a command palette and a sign-in that stays closed until you set it up. Next 16, React 19, Tailwind 4,
TypeScript strict. No other runtime dependency, no analytics, no remote fonts.

It starts with sample data, so you can see it work before you connect anything. Read `AGENTS.md` if a coding agent
works in this project.

## From zero to a running admin

You need Node 22 or newer and pnpm.

```sh
pnpm install

# 1. Make the line for the first person. It asks for a password and does not show it.
pnpm hash-password you@example.com owner

# 2. Put that line, and a random secret, in .env.local
cp .env.example .env.local
#    ADMIN_USERS=you@example.com:owner:scrypt:131072:8:1:...
#    ADMIN_SESSION_SECRET=<the output of: openssl rand -base64 32>

pnpm dev
```

Open <http://localhost:3000>. It leads to `/admin`, and `/admin` leads to `/sign-in` until you are signed in.

Without both settings the admin never opens: there is no default user and no default password. In development the sign-in
page says which setting is missing and the command that makes it; in production it only says that sign-in is not set up.

## Sign-in

- `ADMIN_USERS` holds one entry per person, separated by commas: `email:role:hash`. The role is the id of a role in
  `src/components/admin/roles.ts` (`owner`, `manager`, `support`, `viewer`). The hash is scrypt
  (`scrypt:131072:8:1:<salt>:<key>`); `pnpm hash-password` makes it. Never put a password in the file.
- `ADMIN_SESSION_SECRET` signs the session cookie. At least 32 characters; changing it signs everyone out.
- The session is a signed cookie, `HttpOnly`, `SameSite=Strict`, `Secure` in production, sent only to `/admin`, twelve hours
  long. It ends sooner when the person leaves the list or their role or password changes. A link followed from another site
  (a mail, say) asks you to sign in again, because `Strict` keeps the cookie from such a first request. The browser keeps the
  cookie a day longer than the session lasts, only so that the sign-in page can say "Your session has ended"; the expiry
  signed inside the cookie alone decides, and a cookie past it opens nothing.
- A wrong email and a wrong password get the same answer and cost the same work. Attempts are limited in three ways, each over
  fifteen minutes: five for one email from one address, thirty for one email from anywhere, twenty from one address for any
  email. An attempt is counted before the password is checked, so guesses sent in parallel are limited too, and a right
  password is not counted at all. A stranger who keeps guessing at a colleague's email only uses up their own five; they
  could lock the colleague out only with thirty guesses from many addresses. The counts live in the server's memory, bounded
  against made-up emails.
- After signing in you return to the page you asked for, when it is a path of this admin and nothing else.
- The logic is the part `admin-auth` (`src/auth/`, never edited here: it is a part, with its own tests and README): passwords,
  the session cookie, the throttle, the return path, and the sign-in's two server functions (`src/auth/next/`). This starter
  gives it its settings in `src/access/env.ts`, which reads the roles from `roles.ts`.
- The page is the `admin-sign-in` component (`src/components/admin/sign-in/`, never edited here: it is a part). It says why you are
  here: a page you asked for, a session that ended, or that you signed out (the address carries `reason=ended` or
  `reason=signed-out` after `next`, and nothing else is read). **The first thing to change is the support line** in
  `src/app/sign-in/page.tsx`, with the name of your admin above it (use the `title` of `modules.ts`); `layout="split"` puts the
  name and the line on one side and the form on the other. There is no "Create account" and no "Forgot password": people are
  added in `ADMIN_USERS`. It follows the light or dark the admin keeps in the browser. The German words are `SIGN_IN_LABELS_DE`.
- To change who is asking (your own identity provider, a database of users), change `getUser()` in
  `src/app/admin/user.ts`. It is the only place that decides who is asking: the admin's page and its server functions both
  call it on every request, and nothing relies on a proxy or middleware.

## The people

`ADMIN_USERS` is the only list of who can sign in, so the Team page reads it: it shows the people who really have access, with
their role, and nothing else (never a hash). It offers no invite, role change or deactivation, because none of those could
change who can sign in. To add or remove a person, change `ADMIN_USERS` and restart the server; to change a role, change it there
too, and that person's session ends.

**Your own people.** When people live in a table of your own, replace the two ends together so they cannot disagree: give the
Team module a source over that table (`list`, `get`, and `create`, `update` and `remove` for the actions you want offered), and in
`getUser()` (`src/app/admin/user.ts`) look the person up by the id the cookie names and take the role and the state from the same
row. Return `null` for anyone who is not active, and a deactivation then ends access on the next request. Store password hashes in
that table, and have the sign-in read them from it: `attemptSignIn` in `src/auth/attempt.ts` takes the people as a configuration,
so give it one made from your table (`src/access/env.ts` makes today's from `ADMIN_USERS`).

## The roles

`roles` in `src/components/admin/roles.ts` says who may do what: permission ids, `orders.*` for a whole module, `*` for
everything. What is not granted is denied. A person with no grant for a module does not see it: no link, no command, no search
result, and its address answers "not found". The viewer has no calendar, because appointments hold addresses and door codes. `pnpm test` fails when an action of any module is held by no role but the owner, unless
the test lists it as owner-only on purpose.

## Connect your data

Every module takes a `source`: five functions, `list`, `get`, `create`, `update`, `remove`. Replace the sample in
`modules.ts`:

```ts
orders({ source: myOrders }),   // was: orders({ source: sampleOrders() })
```

`src/components/admin/kit/README.md` shows a source on SQL. Rows are JSON: dates as ISO strings, money in minor units (4800 is
48.00). The audit trail is kept in memory until you pass your own to `conduct()`: `trail: { add, list }`, two functions.

## Add and remove modules

A module is data: its fields, pages, actions and permissions in one object. The list in `modules.ts` is the only place that
names them.

```sh
pnpm admin list                              # what is installed, what is in the list
pnpm admin new invoices --title "Invoices"   # a small module of your own, added to the list
pnpm admin remove settings                   # out of the list; its folder stays
pnpm admin add settings                      # back in
pnpm admin check                             # says what does not fit together
npx @trinity369/use admin-orders             # install another module from Open Context, then: pnpm admin add orders
```

A new module has permissions no role holds yet, so `pnpm test` names them. Give them to a role in `roles.ts`, or list them as
owner-only in `modules.test.ts`.

## Connect a design system

The admin reads the Open Context design tokens (`--oc-*`) and wears them as soon as they are set. Without them it has its own
light and dark look. To use a design system made on claude.ai: put its export unchanged in `design/export/`, copy
`src/design-system/design-tokens/oc-map.example.json` to `design/oc-map.json` and fill it in, then run `pnpm design:sync`. Details are in
`src/design-system/design-tokens/README.md`. The three layouts (`sidebar`, `rail`, `top`) are set in
`src/app/admin/admin-client.tsx`.

## Deploy

```sh
pnpm build        # writes a self-contained server to .next/standalone, with the static files beside it
```

Copy `.next/standalone` to the server and run `node server.js` there with these in its environment:

| Variable | |
|---|---|
| `ADMIN_USERS` | the people, as above |
| `ADMIN_SESSION_SECRET` | the signing secret |
| `PORT`, `HOSTNAME` | where it listens (`0.0.0.0` behind a proxy) |

Serve it over HTTPS (the cookie is `Secure` in production). Have the proxy set `X-Forwarded-For`, which is where the sign-in
throttle reads an address from: without it everybody behind the proxy counts as one address, and twenty wrong passwords from
anybody make everybody wait. On one machine, `pnpm start` runs the same server and reads `.env.local`.

Sessions are signed, not stored, so several instances need nothing shared. The sign-in throttle and the default audit trail are
per process: with more than one instance, give `conduct()` a trail that lives in your database.

## Check it

```sh
pnpm typecheck && pnpm lint && pnpm test
```
