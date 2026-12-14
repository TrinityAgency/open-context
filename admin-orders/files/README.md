# Admin Orders

Orders for a shop: a list with the tabs All, To ship, Unpaid and Returned; a record with highlights, items, the delivery address and a history; and the actions New order, Mark as shipped, Refund and Add note. A badge counts the orders to ship. The overview gets revenue, orders, average order value, revenue over time against the period before, and the orders that need a look.

## Install

```sh
npx @trinity369/use admin-kit admin-orders
node components/admin/kit/conduct.mjs add orders   # needs the admin kit; writes the line below into components/admin/modules.ts
```

```ts
import { orders } from './modules/orders/module';
import { sampleOrders } from './modules/orders/sample';
modules: [orders({ source: sampleOrders() }), /* … */],
```

## Permissions

| Permission | Shown in a roles table as | Allows |
|---|---|---|
| `orders.read` | View orders | the module, its pages, its panels |
| `orders.create` | Create orders | New order |
| `orders.ship` | Mark orders as shipped | Mark as shipped (paid orders not shipped yet: two conditions in `when`) |
| `orders.refund` | Refund orders | Refund (never more than is left on the order) |
| `orders.note` | Add notes to orders | Add note |

Grant `orders.*` for the whole module; without `orders.read` the module is not there for that user.

## Rows

`number`, `customer` and `customerId` (links to the customers module), `items` (a list of `{ product, sku, qty, price, amount }`), `total` and `refunded` (minor units), `payment` (`unpaid`, `paid`, `partlyRefunded`, `refunded`), `fulfilment` (`unfulfilled`, `shipped`, `delivered`, `returned`), `channel` (`search`, `direct`, `social`, `email`: where the order came from), `placedAt` (ISO), `address`, `carrier`, `tracking`, `history` (a list of `{ at, title, text, tone }`).

Every sample function takes `now` (default: today) and moves its dates by whole days, so that the sample's newest day is the day of `now`: `sampleOrders(now)` is about 900 orders over the 365 days up to `now`, growing from about one and a half a day to about four, with quieter weekends, a handful of orders to ship, a few unpaid and some returned lately. Its customers are those of `sampleCustomers()` by id.

Options (the German set is `labels.de.ts`: pass `labels: ORDERS_LABELS_DE`; a few texts: `labels: { ... }`): `source` (required), `labels`.

## Connect your own data

Replace the sample with a `Source` over your tables; the kit's README explains the pattern. A source without `update` or
`create` gives a module to read in: the actions that need them are not offered. Rows leave with the keys listed above,
dates as ISO strings. `update` gets the row the action was decided on (`seen`) and throws `staleRecord` when it has
changed since (a `version` column does it).

```ts
import { staleRecord, type Query, type Source, type Value } from './admin-types';
// `sql` is a tagged template such as postgres.js: every value travels as a parameter, never inside the text.
const column = {   // field key → column: the only names a sort or a patch may use
  number: 'number', customer: 'customer', customerId: 'customer_id', items: 'items', total: 'total',
  refunded: 'refunded', payment: 'payment', fulfilment: 'fulfilment', channel: 'channel', placedAt: 'placed_at',
  address: 'address', carrier: 'carrier', tracking: 'tracking', history: 'history',
};
const sortable = ['number', 'customer', 'total', 'payment', 'fulfilment', 'placedAt'];
const toColumns = (values: Record<string, Value>) => Object.fromEntries(Object.entries(values).map(([key, value]) => [column[key], value]));
const iso = (name: string) => sql`to_char(${sql(name)} at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')`;   // dates leave as ISO strings
const keys = sql`id, number as "number", customer as "customer", customer_id as "customerId", items as "items", total as "total",
  refunded as "refunded", payment as "payment", fulfilment as "fulfilment", channel as "channel",
  ${iso('placed_at')} as "placedAt", address as "address", carrier as "carrier", tracking as "tracking",
  history as "history", version as "version"`;
const filter = ({ search = '', where = {}, between }: Query) => sql`(number ilike ${`%${search}%`} or customer ilike ${`%${search}%`})
  and (${where.payment ?? null}::text[] is null or payment = any(${where.payment ?? []}))
  and (${where.fulfilment ?? null}::text[] is null or fulfilment = any(${where.fulfilment ?? []}))
  and (${where.channel ?? null}::text[] is null or channel = any(${where.channel ?? []}))
  and (${between?.from ?? null}::date is null or placed_at::date between ${between?.from ?? null} and ${between?.to ?? null})`;

const orders: Source = {
  async list(query) {
    const { sort, page = 1, size = 25 } = query;
    const by = sort && sortable.includes(sort.key) ? column[sort.key] : 'placed_at';
    const rows = await sql`select ${keys} from orders where ${filter(query)}
      order by ${sql(by)} ${sort?.dir === 'asc' ? sql`asc` : sql`desc`}, id limit ${size} offset ${(page - 1) * size}`;
    const [{ count }] = await sql`select count(*)::int from orders where ${filter(query)}`;
    return { rows, total: count };
  },
  get: async (id) => (await sql`select ${keys} from orders where id = ${id}`)[0] ?? null,
  create: async (values) => (await sql`insert into orders ${sql(toColumns(values))} returning ${keys}`)[0],
  update: async (id, patch, seen) => {
    const [row] = await sql`update orders set ${sql(toColumns(patch))}, version = version + 1
      where id = ${id} and version = ${seen?.version ?? sql`version`} returning ${keys}`;
    if (!row) throw staleRecord(id);   // the row is another by now: change nothing
    return row;
  },
};
```

`where` arrives as field → allowed values (`payment`, `fulfilment`, `channel`); `between` as a span of days on `placedAt`. The tabs and filters send them.
