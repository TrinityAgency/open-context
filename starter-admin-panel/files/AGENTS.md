# AGENTS.md: how this admin is put together

For whoever changes this project next, a person or a coding agent. Run `pnpm typecheck && pnpm lint && pnpm test` after every
change; all three must pass.

## The shape of it

- **A module is data.** It declares fields, pages, actions, widgets and permissions in one typed object
  (`src/components/admin/kit/admin-types.ts`) and draws nothing. The kit draws it. Write or change modules; do not write screens,
  except as a `custom` page when no view fits.
- **One list.** `src/components/admin/modules.ts` names the modules; `roles.ts` beside it the roles. Navigation, command palette, overview, search,
  permissions and audit trail follow from it. Nothing is registered twice.
- **One door for writes.** Every action passes the same steps in the conductor: the permission, the row still allows it (`when`),
  the input is valid, then it runs and one line goes to the audit trail. A module cannot skip a step.

## Commands

`pnpm admin <command>` is `src/components/admin/kit/conduct.mjs`. It only ever writes whole lines between the two
`// conduct:` marks in `modules.ts`, and files that are not there yet.

| Command | |
|---|---|
| `pnpm admin list` | the modules in the folder, and which are in the list |
| `pnpm admin new <id> --title "Invoices" --one invoice --many invoices` | a small complete module of your own, added to the list |
| `pnpm admin add <id>` / `remove <id>` | a module in or out of the list; its folder stays |
| `pnpm admin check` | what does not fit together (a module not in the list, a changed copy of the vocabulary) |

Keep the two `// conduct:` marks in `modules.ts`. If you edit the file by hand, keep one module per line.

## Where things go

| What | Where |
|---|---|
| your own module | `src/components/admin/modules/<id>/module.ts` (`new` writes it), its sample rows in `sample.ts` |
| the real source behind a module | pass it in `modules.ts`: `orders({ source: mySource })`; five functions, `list`, `get`, `create`, `update`, `remove` |
| who may do what | `roles` in `roles.ts` |
| who can sign in, and the Team page | `ADMIN_USERS`; the Team module reads it through `src/access/people.ts` (read only: change `ADMIN_USERS` and restart to add or remove a person) |
| who is asking | `getUser()` in `src/app/admin/user.ts`, and only there |
| the sign-in page: its name, support line and layout | `src/app/sign-in/page.tsx` (the support line is the first thing an owner changes); the logic is the part `admin-auth` in `src/auth/`, called from `src/app/sign-in/actions.ts` |
| sign-in settings | `ADMIN_USERS` and `ADMIN_SESSION_SECRET` (`.env.example`); `src/access/env.ts` hands them, with the roles, to `src/auth/config.ts` |
| the look | design tokens (`--oc-*`); `src/design-system/`, `pnpm design:sync` |

## Do not

- **Do not edit** `src/components/admin/kit/**`, `src/components/admin/modules/<installed>/**` for modules installed from Open
  Context, `src/auth/**` (the sign-in's logic, `admin-auth`) or `src/design-system/design-tokens/**`. Installing a newer
  version writes them again. Wrap or replace a module
  instead: copy its folder under a new id, or pass your own `source`.
- **Do not give a role `*`** but the owner. Grant `orders.*` or single permissions.
- **Do not import `modules.ts` in a client component.** It holds your sources; it belongs to the server.
- **Do not offer Team actions that the sign-in cannot honour.** The Team source has `list` and `get` only, so the page promises nothing
  else. To move to a table of your own, change the Team source and `getUser()` together: the role and the active state come from the same
  row, and anyone not active gets `null` (README, "The people").
- **Do not read the role from the address, a form or an unsigned cookie.** The role comes from `ADMIN_USERS` through `getUser()`.
- **Do not rely on `proxy.ts` or a layout for safety.** Every page and every server function asks `getUser()` itself.
- **Do not set a default password, a default user or a default secret**, not in code, `.env.example` or a test.
- **Do not put a secret or a password hash in code, in logs or in a commit.** `.env.local` stays out of git.
- **Do not add a dependency** for what the kit has: tables, forms, charts, icons, a command palette. The only dependencies are
  `next`, `react` and `react-dom`.
- **Do not add analytics, telemetry or a remote font.**
- **Do not write text in a component.** The kit's words are in `labels.ts` beside it; the sign-in's are in `src/components/admin/sign-in/labels.ts`. The sign-in page itself is the part `admin-sign-in`: change `NAME`, `SUPPORT` and `layout` in `src/app/sign-in/page.tsx`, never its copy.

## Tests

`src/auth/**/*.test.ts` hold the sign-in's rules: passwords, the session cookie, the throttle, the redirect check, the
configuration and the two server functions. `src/access/people.test.ts` holds the Team page's: the people of `ADMIN_USERS`, never a hash. `src/components/admin/modules.test.ts` holds the roles: every action of every module must be held by a role other
than the owner, or be listed there as owner-only on purpose. A module made by `pnpm admin new` fails it until you decide.
