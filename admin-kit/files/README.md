# Admin kit

An admin dashboard you put together from modules. Name the modules you want in one list; the navigation, the command
palette, the overview, the roles and the audit trail follow from it.

```sh
npx @trinity369/use admin-kit admin-orders admin-customers admin-team admin-audit
node components/admin/kit/conduct.mjs init
node components/admin/kit/conduct.mjs add orders
```

`init` writes the few files your project needs (the route, the server functions, the list of modules) and never
overwrites one. Then connect your sign-in in `app/admin/user.ts`: until it returns a user, the admin shows nothing. A door for it in this kit's own look, with every state drawn, is `admin-sign-in`.

In a `src/` project every path below starts with `src/`.

## The one list

```ts
// components/admin/modules.ts
export const admin = conduct({
  title: 'Samplework',
  modules: [
    orders({ source: sampleOrders() }),
    customers({ source: sampleCustomers() }),
    team({ source: sampleTeam() }),
    audit(),
  ],
  roles: [
    { id: 'owner', label: 'Owner', grants: ['*'] },
    { id: 'support', label: 'Support', grants: ['orders.*', 'customers.read'] },
  ],
});
```

Take a line out and the module is gone everywhere: its pages, its commands, its panels, its permissions, and the links
other modules had to its records. Put it back and they return.

| Command | What it does |
|---|---|
| `conduct.mjs list` | the modules in the folder, and which of them are in the list |
| `conduct.mjs add <id>` | puts an installed module into the list |
| `conduct.mjs remove <id>` | takes it out; its folder stays |
| `conduct.mjs new <id> --title "Invoices"` | writes a small complete module of your own and adds it |
| `conduct.mjs check` | says what does not fit together |

## A module is data

A module says what there is and what may be done with it. It draws nothing, so every page looks and behaves alike.

```ts
// components/admin/modules/notes/module.ts
import { defineModule, type Source } from '../../kit/admin-types';

export const notes = ({ source }: { source: Source }) =>
  defineModule({
    id: 'notes', title: 'Notes', icon: 'file', text: 'Things to remember.',
    access: {
      read: 'notes.read',
      permissions: [{ id: 'notes.read', label: 'See notes' }, { id: 'notes.write', label: 'Write notes' }],
    },
    resource: {
      one: 'note', many: 'notes', titleKey: 'title', searchKeys: ['title'], source,
      fields: [
        { key: 'title', label: 'Title', kind: 'text', sortable: true, edit: { required: true, maxLength: 120 } },
        { key: 'due', label: 'Due', kind: 'date', sortable: true, edit: {} },
      ],
    },
    pages: [
      { view: 'list', path: '', title: 'Notes', columns: ['title', 'due'], empty: { title: 'No notes yet', text: 'Write the first one.' } },
      { view: 'record', path: '/:id', title: 'Note', sections: [{ title: 'Note', fields: ['due'] }] },
    ],
    actions: [
      {
        id: 'create', label: 'New note', on: 'module', access: 'notes.write', needs: ['create'], input: ['title', 'due'],
        run: async ({ input }) => {
          const row = await source.create!(input);
          return { ok: true, summary: `Wrote the note "${input.title}"`, href: `/${row.id}` };
        },
      },
      {
        id: 'edit', label: 'Edit note', on: 'row', access: 'notes.write', needs: ['update'], input: ['title', 'due'], prefill: true,
        run: async ({ rows, input }) => {
          const row = rows[0]!;
          await source.update!(row.id, input, row);
          return { ok: true, summary: `Changed the note "${input.title ?? row.title}"` };
        },
      },
    ],
  });
```

- **`needs`** names what an action cannot do without. Where the source lacks it, the action is not there: no button, no
  command, and the door refuses it. A source of `list` and `get` alone gives a module to read in.
- **`prefill`** starts the form from the record, and only what was changed comes back in `input`. Write what is there and
  leave the rest alone. The same holds for the save of a `form` page.
- **The third argument of `update`** is the row the decision was made on; your source compares it (see below).
- An option of a status field with `retired: true` is offered in no form, and a row that still holds it keeps its name: somebody who left, a service given up. That row can still be saved as it is. On a board its column stands only while cards are in it, and takes none.
- The line under a record in the palette is its first search key that is not the title; `noteKey` on the resource names a better one, such as the date that tells two appointments apart.
- A tab of a list may have an order of its own: `{ id: 'open', label: 'Open', where: { … }, sort: { key: 'due', dir: 'asc' } }`.
- Money in a sentence: write it with `ctx.locale` and `ctx.currency`, so it reads like the amounts on the page. A time of day: with `ctx.timeZone` too.

Pages come as `list`, `record`, `board`, `calendar`, `metrics`, `form`, `matrix` and `feed`; `custom` takes your own
component. Panels come as `stat`, `area`, `line`, `bars`, `split`, `rank`, `funnel`, `heat`, `meter` and `records`.
`admin-types.ts` describes every field of it. A module that does not fit together stops the start with a sentence that
names the module and the key.

A page sends the browser only the fields it shows. A field you declare for a link, a condition or the search and put on
no page stays on the server.

### A calendar of days, weeks and hours

A `calendar` page shows a month of whole days. Name `spans` and it also draws a week and a day with hours; the first span
is what opens, and the address keeps the choice (`?span=week&day=2026-06-15`, `?month=` stays what it is).

```ts
{
  view: 'calendar', path: '/plan', title: 'Plan', startKey: 'start', endKey: 'end', titleKey: 'customer', toneKey: 'state',
  spans: ['week', 'day', 'month'],
  hours: { from: 8, to: 18 },        // the default; an entry outside it stretches the grid
  laneKey: 'who',                    // whose entry it is
  blockedFromKey: 'setup', blockedToKey: 'clearing',   // minutes, drawn as a margin around the entry
  meta: ['address', 'phone', 'service'],
  where: { state: ['asked', 'confirmed', 'done'] },     // a cancelled one takes no time, so it is not drawn
}
```

- **Times** are those of the time zone you give `conduct()`. Every hour stands at the same height in every column, also in the two weeks a year in
  which the clock is changed; an entry reaches from its start to its end on that clock, side by side with those it overlaps; a short one is drawn at least as high as one line, so it can be read and clicked. A
  bare date (a field of kind `date`, or a `datetime` field holding "2026-06-15") is a whole day and stands above the hours.
- **`laneKey`** names a `status` field with `options` and `filterable` (the kit filters by options only; a page that names another stops the
  start with a sentence). A day has a column for each option, in order; a week has a filter for one person or all, kept in the address as
  `f.<key>` like a list's. An entry of somebody who is none of the options stands in a column of its own at the end, never nowhere. With one
  option there is one column and no filter.
- **`blockedFromKey`, `blockedToKey`** name `number` fields of minutes: set-up, travel, clearing. They are drawn as a pale margin that belongs to the
  visit, and they count when entries are laid side by side.
- **`meta`** names the fields written under the title as far as the height allows, as a board's card has them; on a phone all of them, one to a line.
- **`waiting`** says which entries wait for somebody, `{ key: 'state', in: ['asked'] }`: they get a dashed edge and their state in words. Without it nothing is dashed, whatever its tone.
- **`where`** names the entries that are drawn, like a list's tab; leave the others to a list. The person filter narrows it further and never widens it.
- **On a phone** a week is a day with a strip of its seven days above it, a day is a list: time, name, then each field of `meta`. Nothing scrolls sideways.
- **A source** needs nothing new: the page asks `list` for the days it shows with `between`, and for the people chosen with `where`. Days are cut in UTC
  there, so a week or a day also asks for the day before and after, and the view places every entry by the clock of the zone.
- There is no dragging: to move an entry, give the module an action with a form.

## Writes go through one door

Every action, from a button, a row's menu, a dropped card or the palette, takes the same way on the server:

1. the user may do it (denied unless a role grants it),
2. it waits until earlier actions on the same record are done,
3. the rows are read again, still allow it (`when`) and still look as the person saw them,
4. the input meets the fields' rules,
5. it runs, and one line goes to the audit trail.

An action refuses (`ok: false`) before its first write, or throws. When it throws, the rows are read once more: what reads
differently by then is named in the answer and in the trail. So write rows one after another, not all at once: a write still under way at that moment would be missed.

The waiting works inside one server process, and for a minute at most. With several servers your source decides who was
first (`seen`, below). Give your database calls a timeout, so that one that hangs holds nobody up.

A module the user may not read does not exist for them: no link, no command, no search result, no line of the audit
trail, and its address answers like one that was never there. Whoever may open a page that shows the trail sees the lines
of the modules they may read; only the grant `*` also shows those of modules that were taken out since.

The trail is kept in memory until you pass your own `trail` to `conduct()`: two functions, `add` and `list`. `list` gets
a `Query` like a source, with the modules this user may see in `where.module`.

## Your data

A `source` is five functions: `list`, `get`, `create`, `update`, `remove`. Replace `sampleInvoices()` with your own. Rows
are JSON: dates as ISO strings, money in minor units (4800 is 48.00).

This one is complete, for Postgres and the package [postgres](https://github.com/porsager/postgres). The table:

```sql
create table invoices (
  id text primary key default gen_random_uuid()::text,
  number text not null, customer_name text not null, status text not null,
  total_cents integer not null, issued_on date not null,
  version integer not null default 1
);
```

```ts
// components/admin/modules/invoices/source.ts
import postgres from 'postgres';

import { staleRecord, type Query, type Row, type Source, type Value } from '../../kit/admin-types';

const sql = postgres(process.env.DATABASE_URL!);

// The module's keys and your columns. A key that is not here cannot be filtered, sorted or written.
const COLUMNS: Readonly<Record<string, string>> = { number: 'number', customer: 'customer_name', status: 'status', total: 'total_cents', issuedOn: 'issued_on' };

function nameOf(key: string): string {
  const name = COLUMNS[key];
  if (!name) throw new Error(`invoices has no column for "${key}"`);
  return name;
}
const toColumns = (values: Readonly<Record<string, Value>>) => Object.fromEntries(Object.entries(values).map(([key, value]) => [nameOf(key), value]));

// Every column under its key, never `select *`: a column that is not named here stays in the table.
const asRow = sql`id, number, customer_name as customer, status, total_cents as total, to_char(issued_on, 'YYYY-MM-DD') as "issuedOn", version`;

// The rows and their count use the same conditions, or the pages do not add up.
function matching({ search = '', where = {}, between }: Query) {
  let all = sql`true`;
  for (const word of search.split(/\s+/).filter(Boolean)) {
    const like = `%${word.replace(/[\\%_]/g, '\\$&')}%`;
    all = sql`${all} and (number ilike ${like} or customer_name ilike ${like})`;
  }
  for (const [key, values] of Object.entries(where)) {
    if (values.length > 0) all = sql`${all} and ${sql(nameOf(key))} in ${sql(values)}`;
  }
  if (between) all = sql`${all} and ${sql(nameOf(between.key))}::date between ${between.from} and ${between.to}`;
  return all;
}

export const invoicesSource: Source = {
  async list(query) {
    const { sort = { key: 'issuedOn', dir: 'desc' }, page = 1, size = 1000 } = query;
    const [rows, [count]] = await Promise.all([
      sql<Row[]>`
        select ${asRow} from invoices where ${matching(query)}
        order by ${sql(nameOf(sort.key))} ${sort.dir === 'asc' ? sql`asc` : sql`desc`}, id
        limit ${size} offset ${(page - 1) * size}`,
      sql<{ total: number }[]>`select count(*)::int as total from invoices where ${matching(query)}`,
    ]);
    return { rows, total: count?.total ?? 0 };
  },

  async get(id) {
    const [row] = await sql<Row[]>`select ${asRow} from invoices where id = ${id}`;
    return row ?? null;
  },

  async create(values) {
    const [row] = await sql<Row[]>`insert into invoices ${sql(toColumns(values))} returning ${asRow}`;
    return row!;
  },

  // Only if the row is still the one the action was decided on. Otherwise nothing is written, and the admin says so.
  async update(id, patch, seen) {
    const [row] = await sql<Row[]>`
      update invoices set ${sql(toColumns(patch))}, version = version + 1
      where id = ${id} ${seen ? sql`and version = ${Number(seen.version)}` : sql``}
      returning ${asRow}`;
    if (!row) throw staleRecord(id);
    return row;
  },

  async remove(id) {
    await sql`delete from invoices where id = ${id}`;
  },
};
```

`version` is in the row and in no field, so it never leaves the server. Without such a column compare another one that
every write changes, for instance `and updated_at = …`; compare it as text, because a JavaScript `Date` keeps
milliseconds and Postgres microseconds. Leave out `create`, `update` or `remove` and the actions that need them are gone.

## Look

The kit reads the Open Context design tokens, so it wears your design system as soon as one is connected
(`npx @trinity369/use design-tokens`). Without one it has its own light and dark look; `admin.css` holds every value.
Three layouts: `sidebar`, `rail` and `top`.

Texts: `ADMIN_LABELS` in `labels.ts` is English, `ADMIN_LABELS_DE` in `labels.de.ts` German. Pass `labels` to
`conduct()`, the whole set or single ones; the hosts hand them to the screens.

## Updating

Installing a template again writes its files again. If you changed files of the kit, commit first and compare, or add
`--no-overwrite` to keep yours. Your `modules.ts`, your routes and your own modules are never touched.

React 19, Next.js 16, Tailwind 4. No other dependency.
