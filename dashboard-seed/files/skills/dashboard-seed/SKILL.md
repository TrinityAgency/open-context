---
name: dashboard-seed
description: Composes an admin dashboard from a person's sentence with the admin kit ("I run a bike workshop, I need to see repairs, parts and customers"). Finds the things to manage, their fields, states, actions and roles, installs the modules that exist, scaffolds the rest with conduct.mjs, connects a real source, checks it and shows it. Use when someone asks for an admin panel, dashboard, back office, internal tool or "a place to see and manage X".
---

# Dashboard Seed

An admin here is a list of modules. A module is data: fields, pages, actions, widgets and permissions in one typed object
(`admin-types.ts` in the kit). The kit draws it, and derives the navigation, the command palette, the overview, the roles and
the audit trail. You write modules; you never draw screens. A small module is about 100 lines.

## The job, in order

1. **Hear the things.** Take the nouns the person gave: "repairs, parts, customers" are three resources. Do not ask what the
   sentence already says. Ask at most one question, and only about what changes the design: who else uses it, and what they
   must not do.
2. **Model each thing** with the tables below: its fields and their kinds, its states and their tones, the few actions (at most
   five; each verb the person said), who may do each, and what the overview shows first.
3. **Install what exists.** No project yet: `npx @trinity369/use starter-admin-panel` (sign-in, roles, nine modules, on sample
   data, but its Team page lists the real people). Otherwise `npx @trinity369/use admin-kit admin-<id>…`, then `node components/admin/kit/conduct.mjs init` (paths start
   with `src/` in a `src` project). Ready-made modules: `orders`, `customers`, `calendar` (appointments with customers: who, when, with whom; nobody booked twice), `inventory`, `pipeline` (deals on a board),
   `analytics`, `team`, `audit`, `settings`. Use one when the person's thing is that thing. Install `audit` always, and `team` when more than one person signs in.
   Take out what does not fit: `conduct.mjs remove <id>`.
4. **Scaffold the rest:** `conduct.mjs new repairs --title "Repairs" --one repair --many repairs --icon box --group Workshop`
   writes a small working module and adds it to the list. Then shape `module.ts` to the model from step 2.
5. **Connect a real source.** A module takes `source`: `list`, `get` and, for what is written, `create`, `update`, `remove`.
   Ask where the data lives. If it is not known yet, keep the sample and say so in the result. Never invent a connection.
   Leave out what the data does not allow: an action that `needs` it is then not offered, so a source of `list` and `get` is a
   page to read. A real `list` honours `search`, `where` (any of the values), `between` (a span of days on a date key), `sort`,
   `page` and `size`, and returns the true `total` (a count, not the page's length). It selects the columns it names, never
   `select *`, and maps `sort.key` and `where` keys to columns you chose. `update(id, patch, seen)` compares `seen` with the
   stored row and throws `staleRecord(id)` when they differ, which stops two people acting on one old screen.
6. **Roles.** Edit `roles` in `modules.ts`: one role per kind of person, grants as permission ids (`repairs.*` for a module,
   single ids for the risky ones). A new module's permissions are held by the owner only until you grant them.
7. **Check:** `conduct.mjs check`, then the project's typecheck and tests. Fix, do not silence.
8. **Show it.** Start the project, open the admin, and report in plain words: the addresses, what each module shows, which
   data is sample and which is real, who can sign in (the starter stays closed until `ADMIN_USERS` and `ADMIN_SESSION_SECRET`
   are set), and what is not done.

## Which field kind

| The data is | `kind` |
|---|---|
| a person's or firm's name | `person` (initials are drawn) |
| a short text, a paragraph | `text`, `longtext` |
| an amount of money (minor units: 4800 is 48.00) | `money` |
| a count or measure (`unit: 'pcs'`) | `number` |
| a ratio (0.125 is 12.5 %) | `percent` |
| a day, a moment (ISO strings) | `date`, `datetime` |
| one of a few states | `status` with `options` and a `tone` each; `filterable: true` |
| free labels, or several of the options | `tags` |
| yes or no | `boolean` |
| how far along, out of a number | `progress` with `max` |
| a short series of numbers | `trend` |
| an id, a SKU, a ticket number | `code` |
| contact details | `email`, `phone`, `url` |
| rows inside a record (items, history) | `lines` with `columns`; a history has `at`, `title`, `text`, `tone` |
| a record of another module | its own kind plus `ref: { module, idKey }`: it becomes a link |

Tones: `good` done or healthy, `warn` waiting or needs a look, `bad` failed or late, `info` in progress, `neutral` the rest.
Give `edit` only to fields a person may type; a field without it is shown, never typed. An edit form (`prefill`) sends only
what was changed: in `run`, treat `input` as a patch and never assume every key is there.

## Which page, which panel

| The person wants to | `view` |
|---|---|
| find, scan, sort, filter many records | `list` (every module's home; `tabs` for the three usual cuts) |
| read one record whole | `record` (`statusKey`, `highlights`, `historyKey`) |
| move things through states by hand | `board` (`groupBy` a status field, and a `moveAction`) |
| see things on dates | `calendar` |
| watch figures over time | `metrics` with `panels` |
| edit one set of values (settings) | `form` with a `saveAction` |
| see who may do what, or what happened | `matrix`, `feed` |
| something no view draws (a map, a floor plan) | `custom`, last |

| The overview should answer | panel `kind` |
|---|---|
| how much, how many, now | `stat` (with `delta`; `goodWhen: 'down'` for costs and returns) |
| how it moved over time | `area` for volume and money, `line` for rates, `bars` for counts |
| what share each part has | `split` |
| who or what leads | `rank` |
| where they drop out | `funnel` |
| when it is busy (weekday by hour) | `heat` |
| how near a target | `meter` |
| what needs a look today | `records` |

Give each module one to three `widgets`; the first is the figure its owner checks first.

## when, confirm, custom

- **`when`** whenever an action only makes sense in some states (ship only while unshipped). The door reads the row again, so a
  stale screen cannot run it. Still check in `run` what `when` cannot say (an amount against what is left).
- **`confirm`** when an action cannot be undone, costs money, tells a customer or removes something. Not for edits or moves.
- **`needs`** lists what the action cannot do without (`create`, `update`, `remove`). A source without it hides the action, so a
  read-only source never shows a button that fails.
- **`access`** on every action, named `<module>.<verb>`. Anything that moves money, deletes or hands something over gets its own
  permission; ordinary edits share `<module>.write`.
- **`custom`** only when no view fits. It still takes `access`, and its `load` runs on the server with the user's context.

## A complete module

Written for "I run a bike workshop". It is `src/components/admin/modules/repairs/module.ts`, passes `conduct.mjs check` and a
strict typecheck, and in the list it reads `repairs({ source }),`.

```ts
import { defineModule, type AdminModule, type Context, type Source } from '../../kit/admin-types';

const STATES = [
  { value: 'booked', label: 'Booked', tone: 'neutral' },
  { value: 'working', label: 'In the workshop', tone: 'info' },
  { value: 'parts', label: 'Waiting for parts', tone: 'warn' },
  { value: 'ready', label: 'Ready', tone: 'good' },
  { value: 'collected', label: 'Collected', tone: 'neutral' },
] as const;

export function repairs({ source }: { source: Source }): AdminModule {
  const money = (ctx: Context, minor: unknown) => // the page's own locale and currency, never a fixed one
    new Intl.NumberFormat(ctx.locale, { style: 'currency', currency: ctx.currency }).format(Number(minor) / 100);

  return defineModule({
    id: 'repairs', title: 'Repairs', icon: 'box', group: 'Workshop', text: 'Bikes in the workshop, from booking to collection.',
    access: {
      read: 'repairs.read',
      permissions: [
        { id: 'repairs.read', label: 'See repairs' },
        { id: 'repairs.write', label: 'Book and move repairs' },
        { id: 'repairs.collect', label: 'Hand a bike back' },
      ],
    },
    resource: {
      one: 'repair', many: 'repairs', titleKey: 'ticket', searchKeys: ['ticket', 'customer', 'bike'], source,
      fields: [
        { key: 'ticket', label: 'Ticket', kind: 'code', sortable: true },
        { key: 'customer', label: 'Customer', kind: 'person', sortable: true, edit: { required: true, maxLength: 80 } },
        { key: 'bike', label: 'Bike', kind: 'text', edit: { required: true, maxLength: 80, placeholder: 'Make and model' } },
        { key: 'problem', label: 'Problem', kind: 'longtext', edit: { required: true, maxLength: 500 } },
        { key: 'status', label: 'Status', kind: 'status', filterable: true, sortable: true, options: STATES, edit: { required: true } },
        { key: 'due', label: 'Promised for', kind: 'date', sortable: true, edit: {} },
        { key: 'price', label: 'Estimate', kind: 'money', sortable: true, edit: { min: 0 } },
      ],
    },
    pages: [
      {
        view: 'list', path: '', title: 'Repairs', columns: ['ticket', 'customer', 'bike', 'status', 'due'], sort: { key: 'due', dir: 'asc' },
        tabs: [
          { id: 'all', label: 'All' },
          { id: 'open', label: 'Open', where: { status: ['booked', 'working', 'parts'] } },
          { id: 'ready', label: 'Ready', where: { status: ['ready'] } },
        ],
        empty: { title: 'No repairs yet', text: 'Book the first bike and it appears here.' },
      },
      { view: 'board', path: '/board', title: 'Workshop board', groupBy: 'status', card: { title: 'bike', meta: ['due'], person: 'customer' }, sum: 'price', moveAction: 'move' },
      { view: 'record', path: '/:id', title: 'Repair', statusKey: 'status', highlights: ['price', 'due'], sections: [{ title: 'Job', fields: ['bike', 'problem'] }] },
    ],
    actions: [
      {
        id: 'book', label: 'Book a repair', icon: 'plus', tone: 'primary', on: 'module', access: 'repairs.write', needs: ['create'],
        input: ['customer', 'bike', 'problem', 'due', 'price'],
        async run({ input }) {
          const row = await source.create?.({ ...input, status: 'booked', ticket: `R-${Date.now().toString(36).toUpperCase()}` });
          return row ? { ok: true, summary: `Booked ${String(input.bike)} for ${String(input.customer)}`, href: `/${row.id}` } : { ok: false, message: 'Nothing was written.' };
        },
      },
      {
        id: 'move', label: 'Move to…', icon: 'arrow-right', on: 'rows', access: 'repairs.write', needs: ['update'], input: ['status'],
        when: { key: 'status', in: ['booked', 'working', 'parts'] },
        async run({ rows, input }) {
          const status = String(input.status);
          if (status === 'collected') return { ok: false, message: 'Use "Hand back" for that.' }; // it has its own permission
          for (const row of rows) await source.update?.(row.id, { status }, row); // `row` is what was decided on: a changed row is refused
          return { ok: true, summary: `Moved ${rows.length} repairs to ${status}` };
        },
      },
      {
        id: 'collect', label: 'Hand back', icon: 'check', on: 'row', access: 'repairs.collect', needs: ['update'], when: { key: 'status', in: ['ready'] },
        confirm: { title: 'Hand the bike back?', text: 'The repair is closed and leaves the workshop board.' },
        async run({ rows, ...ctx }) {
          const [row] = rows;
          if (!row) return { ok: false, message: 'Nothing to hand back.' };
          await source.update?.(row.id, { status: 'collected' }, row);
          return { ok: true, summary: `Handed back ${String(row.bike)}, estimate ${money(ctx, row.price)}` };
        },
      },
    ],
    widgets: [{
      id: 'ready', title: 'Ready to collect', size: 'm', href: '',
      async load() {
        const { rows } = await source.list({ where: { status: ['ready'] }, size: 5 });
        return { kind: 'records', empty: 'Nothing waits at the counter.', items: rows.map((row) => ({ id: row.id, title: String(row.bike), note: String(row.customer), href: `/${row.id}` })) };
      },
    }],
  });
}
```

The list in `modules.ts` then holds `repairs({ source: workshopRepairs }),` and the role `{ id: 'desk', label: 'Front desk',
grants: ['repairs.read', 'repairs.write'] }`: the desk cannot hand a bike back, and the board cannot do it either.

## Mistakes to avoid

- Writing React for what a view already draws. If you feel the need to, check the tables again, then use `custom`.
- Money as a float or a string, dates as anything but ISO strings, rows that are not plain JSON.
- Money or dates in a sentence with a fixed locale or currency. Use `ctx.locale` and `ctx.currency`, as the worked module does.
- An action with no permission, or one permission for everything. Granting `*` to anyone but the owner.
- An action without `needs` on a source that may lack the function: it shows, then fails.
- A way round a stricter action: a board move to "collected" that skips the `collect` permission and its confirmation.
- Updating without `seen`: pass the row the action was decided on, so a changed row is refused instead of overwritten.
- Reading `input` as a whole row in an edit action. It holds the changed fields only.
- Trusting the screen. Anything the person may not do must be refused in the action, by `access`, `when` and `run`.
- A source that ignores `where`, `between` or `size`, or counts the page instead of the rows: filters, tabs and pagers lie.
- `select *`, or SQL built from `query.sort.key` or `where` keys. Name the columns, and map keys to columns you chose.
- `new Date()` in a module. Use `ctx.now`, so samples and tests stay still.
- Importing one module from another. Link with `ref`. Editing `kit/**` or an installed module: copy it under a new id.
- A secret, a connection string or a real person's data in a module or a sample. Samples are invented, emails at example.com.
- Editing `modules.ts` outside the two `// conduct:` marks, or two modules on one line.
- Calling it done before `conduct.mjs check`, the typecheck and a look at the running admin.
