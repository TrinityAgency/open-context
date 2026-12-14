# Admin sign-in

The door of an admin dashboard, in the admin kit's own look. It says which admin this is, why you are here when there is
a reason, and whom to ask when you have no access. It works before the scripts have loaded. It is the page only: the
check of the password, the throttle and the cookie stay yours (the starter `starter-admin-panel` has them, proven).

**Needs admin-kit** (`npx @trinity369/use admin-kit`): the look is its stylesheet, `admin.css`. This component imports nothing from the kit.

```sh
npx @trinity369/use admin-kit admin-sign-in
```

## The page

```tsx
// app/sign-in/page.tsx
import { SignIn } from '@/components/admin/sign-in/sign-in';
import { signIn } from './actions';

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return <SignIn name="Samplework" signIn={signIn} next={next} support="No access? Ask Mara." />;
}
```

| Prop | |
|---|---|
| `name` | which admin this is: the heading, the first thing the eye meets |
| `signIn` | your action, `(previous, form) => Promise<SignInState>` |
| `next` | where to go after signing in; sent back to the action as the hidden field `next` (check it there: only paths of your admin) |
| `state` | what the page starts with, for a reason or a closed door (below). Default `idle` |
| `support` | one line you write, below the form: "No access? Ask Mara." There is no "Create account" and no "Forgot password" |
| `layout` | `card` (default) or `split`: the name and the support line on one side, the form on the other, a hairline between; stacked on a phone |
| `labels` | single words to replace; `SIGN_IN_LABELS_DE` from `labels.de.ts` is the German set: `labels={SIGN_IN_LABELS_DE}` |

The `main` carries `data-layout` and `data-theme`. The first is the layout it drew; the second is the look on screen.

## The action's duties

The form posts `email`, `password` and, when you gave `next`, `next`. The action returns a `SignInState` or redirects when the
person is in. It must also work without scripts (a plain form post), so use it as `useActionState` does: return the state, never throw for a wrong password.

- Answer a wrong email and a wrong password the same way (`failed`), at the same cost.
- Keep the email in the answer (`email`); the password is never sent back.
- Count attempts yourself and answer `throttled` (with `minutes` when you know the wait) or `busy`.
- Check `next` before you redirect to it.

## States

```ts
type SignInState =
  | { status: 'idle' } | { status: 'asked' }               // asked: a deep link brought you here
  | { status: 'failed'; email: string }
  | { status: 'throttled'; email: string; minutes?: number }
  | { status: 'busy'; email: string }
  | { status: 'ended' } | { status: 'signed-out' }        // reasons: a quiet line above the fields
  | { status: 'code'; email: string; wrong?: boolean }     // prepared, not supported: drawn, no logic
  | { status: 'not-set-up'; help?: readonly SetupItem[] };
```

A reason (`asked`, `ended`, `signed-out`) is a quiet line (`role="status"`) and takes no focus. A refusal is a panel
(`role="alert"`): after `failed` focus goes to the password field (empty, the email kept, described by the message), after
`throttled` and `busy` to the message, after a wrong code to the code field. A second refusal in a row is said again, also when the
words are the same and focus is in the field already.

`not-set-up` draws no form: one sentence. With `help` (give it in development only: a stranger learns from it how the server is set up) it lists
each setting, what is wrong, how to make it and the command.

`code` is a second step: the door draws a code field for it and sends `code` (and `email`) to your action. The logic is not part of this component.

## Light and dark

The admin kit keeps the choice in this browser under `admin-look`. The door reads the same key, then a `data-theme` around
it, then the device, before the first paint, and writes nothing. Without scripts it is light.
