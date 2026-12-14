# Admin Inventory

What is on the shelf: a list with the tabs All, Low and Out of stock, each product with a bar of its stock against a full shelf and a 30-day trend; a record; and the actions Adjust stock (may be negative, never below zero), Reorder (for several products at once) and Edit price. The overview lists the products running low.

## Install

```sh
npx @trinity369/use admin-kit admin-inventory
node components/admin/kit/conduct.mjs add inventory   # needs the admin kit; writes the line below into components/admin/modules.ts
```

```ts
import { inventory } from './modules/inventory/module';
import { sampleInventory } from './modules/inventory/sample';
modules: [inventory({ source: sampleInventory() }), /* … */],
```

## Permissions

| Permission | Shown in a roles table as | Allows |
|---|---|---|
| `inventory.read` | View inventory | the module, its pages, its panel |
| `inventory.adjust` | Adjust stock | Adjust stock |
| `inventory.reorder` | Reorder stock | Reorder |
| `inventory.price` | Change prices | Edit price |

Grant `inventory.*` for the whole module; without `inventory.read` the module is not there for that user.

## Rows

`product`, `sku`, `category` (`lamps`, `desks`, `seating`, `storage`, `accessories`), `price` (minor units), `stock`, `fullLevel`, `reorderPoint`, `onOrder`, `status` (`in`, `low`, `out`: follows the stock), `trend` (30 numbers, the last is today).

Every sample function takes `now` (default: today) and moves its dates by whole days, so that the sample's newest day is the day of `now`: `sampleInventory(now)` is 40 products in their finishes, with a 30-day trend that ends today.

Options (the German set is `labels.de.ts`: pass `labels: INVENTORY_LABELS_DE`; a few texts: `labels: { ... }`): `source` (required), `labels`.

## Connect your own data

Replace the sample with a `Source` over your tables; the kit's README explains the pattern. A source without `update` or
`create` gives a module to read in: the actions that need them are not offered. Rows leave with the keys listed above,
dates as ISO strings. `update` gets the row the action was decided on (`seen`) and throws `staleRecord` when it has
changed since (a `version` column does it).

```ts
import { staleRecord, type Query, type Source, type Value } from './admin-types';
// `sql` is a tagged template such as postgres.js: every value travels as a parameter, never inside the text.
const column = {   // field key → column: the only names a sort or a patch may use
  product: 'product', sku: 'sku', category: 'category', price: 'price', stock: 'stock', fullLevel: 'full_level',
  reorderPoint: 'reorder_point', onOrder: 'on_order', status: 'status', trend: 'trend',
};
const sortable = ['product', 'sku', 'price', 'stock', 'status'];
const toColumns = (values: Record<string, Value>) => Object.fromEntries(Object.entries(values).map(([key, value]) => [column[key], value]));
const keys = sql`id, product as "product", sku as "sku", category as "category", price as "price", stock as "stock",
  full_level as "fullLevel", reorder_point as "reorderPoint", on_order as "onOrder", status as "status",
  trend as "trend", version as "version"`;
const filter = ({ search = '', where = {}, between }: Query) => sql`(product ilike ${`%${search}%`} or sku ilike ${`%${search}%`})
  and (${where.category ?? null}::text[] is null or category = any(${where.category ?? []}))
  and (${where.status ?? null}::text[] is null or status = any(${where.status ?? []}))`;

const inventory: Source = {
  async list(query) {
    const { sort, page = 1, size = 25 } = query;
    const by = sort && sortable.includes(sort.key) ? column[sort.key] : 'product';
    const rows = await sql`select ${keys} from products where ${filter(query)}
      order by ${sql(by)} ${sort?.dir === 'asc' ? sql`asc` : sql`desc`}, id limit ${size} offset ${(page - 1) * size}`;
    const [{ count }] = await sql`select count(*)::int from products where ${filter(query)}`;
    return { rows, total: count };
  },
  get: async (id) => (await sql`select ${keys} from products where id = ${id}`)[0] ?? null,
  update: async (id, patch, seen) => {
    const [row] = await sql`update products set ${sql(toColumns(patch))}, version = version + 1
      where id = ${id} and version = ${seen?.version ?? sql`version`} returning ${keys}`;
    if (!row) throw staleRecord(id);   // the row is another by now: change nothing
    return row;
  },
};
```

Products have no date field, so `between` is never sent. `update` receives camelCase keys: `toColumns` maps them.
