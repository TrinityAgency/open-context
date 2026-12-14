# Admin Audit Trail

Every change made in the admin: who did what, and when, newest first and grouped by day. The kit writes a line after each action that went through; this module only reads them. The overview gets a panel with the latest changes.

## Install

```sh
npx @trinity369/use admin-kit admin-audit
node components/admin/kit/conduct.mjs add audit   # needs the admin kit; writes the line below into components/admin/modules.ts
```

```ts
import { audit } from './modules/audit/module';
modules: [audit(), /* … */],
```

## Permissions

| Permission | Shown in a roles table as | Allows |
|---|---|---|
| `audit.read` | View the audit trail | the page and the panel |

Grant `audit.*` for the whole module; without `audit.read` the module is not there for that user.

## Rows

This module has no rows of its own. It reads the trail the admin keeps (`TrailEntry` in `admin-types.ts`). `sampleTrail(now)` returns about forty sample entries, each agreeing with the record it names in the other samples (an order marked shipped is shipped, a refund is the refunded amount); give them to the admin as its starting trail with `memoryTrail(sampleTrail(now))`. `sampleAudit(now)` returns the same lines as a `Source`. Their dates end on the day of `now`.

Options (the German set is `labels.de.ts`: pass `labels: AUDIT_LABELS_DE`; a few texts: `labels: { ... }`): `labels`.

## Connect your own data

Replace the sample with a `Source` over your tables; the kit's README explains the pattern. A source without `update` or
`create` gives a module to read in: the actions that need them are not offered. Rows leave with the keys listed above,
dates as ISO strings. `update` gets the row the action was decided on (`seen`) and throws `staleRecord` when it has
changed since (a `version` column does it).

```sql
create table audit_trail (
  id text primary key, at timestamptz not null, user_id text not null, user_name text not null, module text not null,
  module_title text not null, action text not null, action_label text not null, targets jsonb not null, summary text not null,
  tone text not null
);
```

```ts
import type { Query } from './modules/audit/admin-types';
import type { TrailStore } from './kit/conductor/conduct';
// `sql` is a tagged template such as postgres.js: every value travels as a parameter, never inside the text.
const column = { at: 'at', userName: 'user_name', moduleTitle: 'module_title', action: 'action' };   // the only names a sort may use
const keys = sql`id, to_char(at at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') as "at", user_id as "userId", user_name as "userName",
  module as "module", module_title as "moduleTitle", action as "action", action_label as "actionLabel", targets as "targets",
  summary as "summary", tone as "tone"`;
const filter = ({ search = '', where = {}, between }: Query) => sql`(summary ilike ${`%${search}%`} or targets::text ilike ${`%${search}%`})
  and (${where.module ?? null}::text[] is null or module = any(${where.module ?? []}))
  and (${where.tone ?? null}::text[] is null or tone = any(${where.tone ?? []}))
  and (${between?.from ?? null}::date is null or at::date between ${between?.from ?? null} and ${between?.to ?? null})`;

const trail: TrailStore = {
  async add(entry) {
    await sql`insert into audit_trail (id, at, user_id, user_name, module, module_title, action, action_label, targets, summary, tone)
      values (${entry.id}, ${entry.at}, ${entry.userId}, ${entry.userName}, ${entry.module}, ${entry.moduleTitle}, ${entry.action},
        ${entry.actionLabel}, ${sql.json(entry.targets)}, ${entry.summary}, ${entry.tone})`;   // never updated, never removed
  },
  async list(query) {
    const { sort, page = 1, size = 50 } = query;
    const by = sort && sort.key in column ? column[sort.key as keyof typeof column] : 'at';
    const rows = await sql`select ${keys} from audit_trail where ${filter(query)}
      order by ${sql(by)} ${sort?.dir === 'asc' ? sql`asc` : sql`desc`}, id limit ${size} offset ${(page - 1) * size}`;
    const [{ count }] = await sql`select count(*)::int from audit_trail where ${filter(query)}`;
    return { rows, total: count };
  },
};   // conduct({ ..., trail })
```

A record's page asks for its own lines by searching for its id, so `list` finds an entry by the ids in its `targets`.
