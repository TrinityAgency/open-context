# Admin Team

Who can sign in, and as what: a list with the tabs All, Active, Invited and Deactivated, a record, and the actions Invite member, Change role, Deactivate (never your own account) and Reactivate. The page `/roles` shows every role against every permission of the installed modules.

## Install

```sh
npx @trinity369/use admin-kit admin-team
node components/admin/kit/conduct.mjs add team   # needs the admin kit; writes the line below into components/admin/modules.ts
```

```ts
import { team } from './modules/team/module';
import { sampleTeam } from './modules/team/sample';
modules: [team({ source: sampleTeam() }), /* … */],
```

## Permissions

| Permission | Shown in a roles table as | Allows |
|---|---|---|
| `team.read` | View team members | the module, its pages |
| `team.invite` | Invite members | Invite member |
| `team.role` | Change roles | Change role |
| `team.deactivate` | Deactivate and reactivate members | Deactivate, Reactivate |

Grant `team.*` for the whole module; without `team.read` the module is not there for that user.

## Rows

`name`, `email`, `role` (the id of one of your roles), `lastSeen` (ISO, or null for someone who has not signed in), `state` (`active`, `invited`, `deactivated`). A member is you when the row `id` or the `email` is the signed-in user's.

Every sample function takes `now` (default: today) and moves its dates by whole days, so that the sample's newest day is the day of `now`: `sampleTeam(now)` is 14 people; the first four are the users of the preview.

Options (the German set is `labels.de.ts`: pass `labels: TEAM_LABELS_DE`; a few texts: `labels: { ... }`): `source` (required), `labels`, `roles` (a list of `{ value, label, tone? }` that matches the role ids you give `conduct()`; default owner, manager, support, viewer).

## Connect your own data

Replace the sample with a `Source` over your tables; the kit's README explains the pattern. A source without `update` or
`create` gives a module to read in: the actions that need them are not offered. Rows leave with the keys listed above,
dates as ISO strings. `update` gets the row the action was decided on (`seen`) and throws `staleRecord` when it has
changed since (a `version` column does it).

```ts
import { staleRecord, type Query, type Source, type Value } from './admin-types';
// `sql` is a tagged template such as postgres.js: every value travels as a parameter, never inside the text.
const column = {   // field key → column: the only names a sort or a patch may use
  name: 'name', email: 'email', role: 'role', lastSeen: 'last_seen', state: 'state',
};
const sortable = ['name', 'email', 'role', 'lastSeen'];
const toColumns = (values: Record<string, Value>) => Object.fromEntries(Object.entries(values).map(([key, value]) => [column[key], value]));
const iso = (name: string) => sql`to_char(${sql(name)} at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')`;   // dates leave as ISO strings
const keys = sql`id, name as "name", email as "email", role as "role", ${iso('last_seen')} as "lastSeen", state as "state",
  version as "version"`;
const filter = ({ search = '', where = {}, between }: Query) => sql`(name ilike ${`%${search}%`} or email ilike ${`%${search}%`})
  and (${where.role ?? null}::text[] is null or role = any(${where.role ?? []}))
  and (${where.state ?? null}::text[] is null or state = any(${where.state ?? []}))
  and (${between?.from ?? null}::date is null or last_seen::date between ${between?.from ?? null} and ${between?.to ?? null})`;

const members: Source = {
  async list(query) {
    const { sort, page = 1, size = 25 } = query;
    const by = sort && sortable.includes(sort.key) ? column[sort.key] : 'name';
    const rows = await sql`select ${keys} from members where ${filter(query)}
      order by ${sql(by)} ${sort?.dir === 'asc' ? sql`asc` : sql`desc`}, id limit ${size} offset ${(page - 1) * size}`;
    const [{ count }] = await sql`select count(*)::int from members where ${filter(query)}`;
    return { rows, total: count };
  },
  get: async (id) => (await sql`select ${keys} from members where id = ${id}`)[0] ?? null,
  create: async (values) => (await sql`insert into members ${sql(toColumns(values))} returning ${keys}`)[0],
  update: async (id, patch, seen) => {
    const [row] = await sql`update members set ${sql(toColumns(patch))}, version = version + 1
      where id = ${id} and version = ${seen?.version ?? sql`version`} returning ${keys}`;
    if (!row) throw staleRecord(id);   // the row is another by now: change nothing
    return row;
  },
};
```

This module marks a member; it sends no invitation and ends no session. See below.

## Making it real

The module marks a member; your sign-in decides who gets in. In `app/admin/user.ts` look the person up in this source, give
back nothing for a deactivated one, and take the role from the row. An invitation is sent where you create the member.

```ts
export async function getUser(email: string) {
  const member = (await members.list({ search: email, size: 5 })).rows.find((row) => row.email === email);
  return member && member.state !== 'deactivated' ? { id: member.id, name: String(member.name), email, role: String(member.role) } : null;
}
```
