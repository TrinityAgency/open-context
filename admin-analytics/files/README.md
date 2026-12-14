# Admin Analytics

Visits, orders and revenue over time and where they come from: one page with the ranges 7 days, 30 days, 90 days and 12 months and ten panels. Every figure comes from one set of daily rows, so the channels add up to the sessions, the hours to the sessions, the products to the revenue and the last funnel step to the orders. It has no resource and no actions.

## Install

```sh
npx @trinity369/use admin-kit admin-analytics
node components/admin/kit/conduct.mjs add analytics   # needs the admin kit; writes the line below into components/admin/modules.ts
```

```ts
import { analytics } from './modules/analytics/module';
modules: [analytics(), /* … */],
```

## Permissions

| Permission | Shown in a roles table as | Allows |
|---|---|---|
| `analytics.read` | View analytics | the page |

Grant `analytics.*` for the whole module; without `analytics.read` the module is not there for that user.

## Rows

one row per day, oldest first: `date` (YYYY-MM-DD), `sessions`, `channels` (sessions) and `orders` (each `{ search, direct, social, email }`; the channels add up to `sessions`), `revenue` (paid orders, net of refunds, in minor units), `goal` (optional: what the day was meant to bring in; the meter adds them up, and without them it spreads `monthlyGoal`), `products` (product name → revenue; adds up to `revenue`), `hours` (24 numbers; add up to `sessions`), `views`, `carts`, `checkouts`.

Every sample function takes `now` (default: today) and moves its dates by whole days, so that the sample's newest day is the day of `now`: `sampleAnalytics(now)` is 365 days built from the same orders as `sampleOrders()`: the same revenue, the same number of orders and the same split by channel and product for any range.

Options (the German set is `labels.de.ts`: pass `labels: ANALYTICS_LABELS_DE`; a few texts: `labels: { ... }`): `source` (default: a sample year, so a first look needs nothing), `labels`, `monthlyGoal` (the meter's full mark per 30 days, minor units).

## Connect your own data

Replace the sample with a `Source` over your tables; the kit's README explains the pattern. A source without `update` or
`create` gives a module to read in: the actions that need them are not offered. Rows leave with the keys listed above,
dates as ISO strings. `update` gets the row the action was decided on (`seen`) and throws `staleRecord` when it has
changed since (a `version` column does it).

```ts
import { type Query, type Source } from './admin-types';
// `sql` is a tagged template such as postgres.js: every value travels as a parameter, never inside the text.
const column = { date: 'day', sessions: 'sessions', revenue: 'revenue' };   // field key → column: the only names a sort may use
const keys = sql`to_char(day, 'YYYY-MM-DD') as id, to_char(day, 'YYYY-MM-DD') as "date", sessions as "sessions",
  json_build_object('search', s_search, 'direct', s_direct, 'social', s_social, 'email', s_email) as "channels",
  json_build_object('search', o_search, 'direct', o_direct, 'social', o_social, 'email', o_email) as "orders",
  revenue as "revenue", goal as "goal", products as "products", hours as "hours", views as "views", carts as "carts", checkouts as "checkouts"`;
const filter = ({ search = '', between }: Query) => sql`(day::text ilike ${`%${search}%`})
  and (${between?.from ?? null}::date is null or day between ${between?.from ?? null} and ${between?.to ?? null})`;

const days: Source = {
  async list(query) {
    const { sort, page = 1, size = 500 } = query;
    const by = sort && sort.key in column ? column[sort.key as keyof typeof column] : 'day';
    const rows = await sql`select ${keys} from daily_figures where ${filter(query)}
      order by ${sql(by)} ${sort?.dir === 'desc' ? sql`desc` : sql`asc`} limit ${size} offset ${(page - 1) * size}`;
    const [{ count }] = await sql`select count(*)::int from daily_figures where ${filter(query)}`;
    return { rows, total: count };
  },
  get: async (id) => (await sql`select ${keys} from daily_figures where day = ${id}`)[0] ?? null,
};
```

The module asks for two periods of the longest range, so keep at least two years of days. Nothing here is written.
