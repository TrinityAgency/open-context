# Admin Pipeline

Deals from first contact to won or lost: a board with one column per stage and the value summed in each head, a list at `/all`, a calendar by close date at `/calendar` and a record with its history. Dropping a card runs the action Move to stage; a deal marked Lost must say why. The overview gets the open pipeline value and a funnel of the stages.

## Install

```sh
npx @trinity369/use admin-kit admin-pipeline
node components/admin/kit/conduct.mjs add pipeline   # needs the admin kit; writes the line below into components/admin/modules.ts
```

```ts
import { pipeline } from './modules/pipeline/module';
import { samplePipeline } from './modules/pipeline/sample';
modules: [pipeline({ source: samplePipeline() }), /* … */],
```

## Permissions

| Permission | Shown in a roles table as | Allows |
|---|---|---|
| `pipeline.read` | View the pipeline | the module, its pages, its panels |
| `pipeline.create` | Create deals | New deal |
| `pipeline.move` | Move deals between stages | Move to stage, Mark as lost |

Grant `pipeline.*` for the whole module; without `pipeline.read` the module is not there for that user.

## Rows

`title`, `company` and `customerId` (links to the customers module; null for a prospect), `value` (minor units), `stage` (`lead`, `qualified`, `proposal`, `negotiation`, `won`, `lost`), `owner`, `nextStep`, `closeDate` (a date), `lostReason`, `history` (a list of `{ at, title, text, tone }`).

Every sample function takes `now` (default: today) and moves its dates by whole days, so that the sample's newest day is the day of `now`: `samplePipeline(now)` is 46 deals worth about 2,000 to 60,000 each; the open deals close up to seven weeks after `now`. Its firms are customers of `sampleCustomers()` by id.

Options (the German set is `labels.de.ts`: pass `labels: PIPELINE_LABELS_DE`; a few texts: `labels: { ... }`): `source` (required), `labels`.

## Connect your own data

Replace the sample with a `Source` over your tables; the kit's README explains the pattern. A source without `update` or
`create` gives a module to read in: the actions that need them are not offered. Rows leave with the keys listed above,
dates as ISO strings. `update` gets the row the action was decided on (`seen`) and throws `staleRecord` when it has
changed since (a `version` column does it).

```ts
import { staleRecord, type Query, type Source, type Value } from './admin-types';
// `sql` is a tagged template such as postgres.js: every value travels as a parameter, never inside the text.
const column = {   // field key → column: the only names a sort or a patch may use
  title: 'title', company: 'company', customerId: 'customer_id', value: 'value', stage: 'stage', owner: 'owner',
  nextStep: 'next_step', closeDate: 'close_date', lostReason: 'lost_reason', history: 'history',
};
const sortable = ['title', 'company', 'value', 'stage', 'owner', 'closeDate'];
const toColumns = (values: Record<string, Value>) => Object.fromEntries(Object.entries(values).map(([key, value]) => [column[key], value]));
const keys = sql`id, title as "title", company as "company", customer_id as "customerId", value as "value", stage as "stage",
  owner as "owner", next_step as "nextStep", to_char(close_date, 'YYYY-MM-DD') as "closeDate",
  lost_reason as "lostReason", history as "history", version as "version"`;
const filter = ({ search = '', where = {}, between }: Query) => sql`(title ilike ${`%${search}%`} or company ilike ${`%${search}%`} or owner ilike ${`%${search}%`})
  and (${where.stage ?? null}::text[] is null or stage = any(${where.stage ?? []}))
  and (${between?.from ?? null}::date is null or close_date::date between ${between?.from ?? null} and ${between?.to ?? null})`;

const deals: Source = {
  async list(query) {
    const { sort, page = 1, size = 25 } = query;
    const by = sort && sortable.includes(sort.key) ? column[sort.key] : 'close_date';
    const rows = await sql`select ${keys} from deals where ${filter(query)}
      order by ${sql(by)} ${sort?.dir === 'asc' ? sql`asc` : sql`desc`}, id limit ${size} offset ${(page - 1) * size}`;
    const [{ count }] = await sql`select count(*)::int from deals where ${filter(query)}`;
    return { rows, total: count };
  },
  get: async (id) => (await sql`select ${keys} from deals where id = ${id}`)[0] ?? null,
  create: async (values) => (await sql`insert into deals ${sql(toColumns(values))} returning ${keys}`)[0],
  update: async (id, patch, seen) => {
    const [row] = await sql`update deals set ${sql(toColumns(patch))}, version = version + 1
      where id = ${id} and version = ${seen?.version ?? sql`version`} returning ${keys}`;
    if (!row) throw staleRecord(id);   // the row is another by now: change nothing
    return row;
  },
};
```

The board asks for the deals in pages of 500; a close date of an open deal may lie in the future.
