# Admin Customers

People and firms that buy from you: a list with the tabs Active, People, Firms and Archived; a record; and the actions Add customer, Edit customer (the form starts from the current values), Archive and Restore. The overview gets new customers and the top customers by lifetime value.

## Install

```sh
npx @trinity369/use admin-kit admin-customers
node components/admin/kit/conduct.mjs add customers   # needs the admin kit; writes the line below into components/admin/modules.ts
```

```ts
import { customers } from './modules/customers/module';
import { sampleCustomers } from './modules/customers/sample';
modules: [customers({ source: sampleCustomers() }), /* … */],
```

## Permissions

| Permission | Shown in a roles table as | Allows |
|---|---|---|
| `customers.read` | View customers | the module, its pages, its panels |
| `customers.create` | Add customers | Add customer |
| `customers.edit` | Edit customers | Edit customer |
| `customers.archive` | Archive and restore customers | Archive, Restore |

Grant `customers.*` for the whole module; without `customers.read` the module is not there for that user.

## Rows

`name`, `email` (unique), `kind` (`person`, `firm`), `since` (a date), `orders`, `lifetime` (minor units), `status` (`active`, `archived`), `tags` (a list of `vip`, `office`, `gift`, `newsletter`), `notes`.

Every sample function takes `now` (default: today) and moves its dates by whole days, so that the sample's newest day is the day of `now`: `sampleCustomers(now)` is 52 customers; the regulars' order counts and lifetime values include the orders of `sampleOrders()`, so the two never contradict each other.

Options (the German set is `labels.de.ts`: pass `labels: CUSTOMERS_LABELS_DE`; a few texts: `labels: { ... }`): `source` (required), `labels`.

## Connect your own data

Replace the sample with a `Source` over your tables; the kit's README explains the pattern. A source without `update` or
`create` gives a module to read in: the actions that need them are not offered. Rows leave with the keys listed above,
dates as ISO strings. `update` gets the row the action was decided on (`seen`) and throws `staleRecord` when it has
changed since (a `version` column does it).

```ts
import { staleRecord, type Query, type Source, type Value } from './admin-types';
// `sql` is a tagged template such as postgres.js: every value travels as a parameter, never inside the text.
const column = {   // field key → column: the only names a sort or a patch may use
  name: 'name', email: 'email', kind: 'kind', since: 'since', orders: 'orders', lifetime: 'lifetime', status: 'status',
  tags: 'tags', notes: 'notes',
};
const sortable = ['name', 'email', 'since', 'orders', 'lifetime'];
const toColumns = (values: Record<string, Value>) => Object.fromEntries(Object.entries(values).map(([key, value]) => [column[key], value]));
const keys = sql`id, name as "name", email as "email", kind as "kind", to_char(since, 'YYYY-MM-DD') as "since", orders as "orders",
  lifetime as "lifetime", status as "status", tags as "tags", notes as "notes", version as "version"`;
const filter = ({ search = '', where = {}, between }: Query) => sql`(name ilike ${`%${search}%`} or email ilike ${`%${search}%`})
  and (${where.kind ?? null}::text[] is null or kind = any(${where.kind ?? []}))
  and (${where.status ?? null}::text[] is null or status = any(${where.status ?? []}))
  and (${where.tags ?? null}::text[] is null or tags && ${where.tags ?? []})
  and (${between?.from ?? null}::date is null or since::date between ${between?.from ?? null} and ${between?.to ?? null})`;

const customers: Source = {
  async list(query) {
    const { sort, page = 1, size = 25 } = query;
    const by = sort && sortable.includes(sort.key) ? column[sort.key] : 'name';
    const rows = await sql`select ${keys} from customers where ${filter(query)}
      order by ${sql(by)} ${sort?.dir === 'asc' ? sql`asc` : sql`desc`}, id limit ${size} offset ${(page - 1) * size}`;
    const [{ count }] = await sql`select count(*)::int from customers where ${filter(query)}`;
    return { rows, total: count };
  },
  get: async (id) => (await sql`select ${keys} from customers where id = ${id}`)[0] ?? null,
  create: async (values) => (await sql`insert into customers ${sql(toColumns(values))} returning ${keys}`)[0],
  update: async (id, patch, seen) => {
    const [row] = await sql`update customers set ${sql(toColumns(patch))}, version = version + 1
      where id = ${id} and version = ${seen?.version ?? sql`version`} returning ${keys}`;
    if (!row) throw staleRecord(id);   // the row is another by now: change nothing
    return row;
  },
};
```

`tags` is a list column: `where.tags` matches any of the values.
