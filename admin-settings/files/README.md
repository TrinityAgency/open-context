# Admin Settings

One form in three sections, General, Orders and Notifications, kept in a single row. Saving checks the fields and writes one line to the audit trail that names what changed. Saving without a change is refused and says so.

## Install

```sh
npx @trinity369/use admin-kit admin-settings
node components/admin/kit/conduct.mjs add settings   # needs the admin kit; writes the line below into components/admin/modules.ts
```

```ts
import { settings } from './modules/settings/module';
modules: [settings(), /* … */],
```

## Permissions

| Permission | Shown in a roles table as | Allows |
|---|---|---|
| `settings.read` | View settings | the page |
| `settings.edit` | Change settings | Save settings |

Grant `settings.*` for the whole module; without `settings.read` the module is not there for that user.

## Rows

one row with the id `shop`: `storeName`, `contactEmail`, `supportPhone`, `currency` (`EUR`, `GBP`, `USD`), `language` (`en`, `de`), `freeShippingFrom` (minor units), `holdUnpaidDays`, `allowBackorders`, `notifyNewOrder`, `notifyLowStock`, `digest` (`daily`, `weekly`, `off`), `notifyEmail`.

Options (the German set is `labels.de.ts`: pass `labels: SETTINGS_LABELS_DE`; a few texts: `labels: { ... }`): `source` (default: a sample row in memory), `labels`.

## Connect your own data

Replace the sample with a `Source` over your tables; the kit's README explains the pattern. A source without `update` or
`create` gives a module to read in: the actions that need them are not offered. Rows leave with the keys listed above,
dates as ISO strings. `update` gets the row the action was decided on (`seen`) and throws `staleRecord` when it has
changed since (a `version` column does it).

```ts
import { staleRecord, type Source } from './admin-types';
// `sql` is a tagged template such as postgres.js: every value travels as a parameter, never inside the text.
const column = { storeName: 'store_name', contactEmail: 'contact_email', supportPhone: 'support_phone', currency: 'currency',
  language: 'language', freeShippingFrom: 'free_shipping_from', holdUnpaidDays: 'hold_unpaid_days', allowBackorders: 'allow_backorders',
  notifyNewOrder: 'notify_new_order', notifyLowStock: 'notify_low_stock', digest: 'digest', notifyEmail: 'notify_email' };
const keys = sql`'shop' as id, store_name as "storeName", contact_email as "contactEmail", support_phone as "supportPhone",
  currency as "currency", language as "language", free_shipping_from as "freeShippingFrom", hold_unpaid_days as "holdUnpaidDays",
  allow_backorders as "allowBackorders", notify_new_order as "notifyNewOrder", notify_low_stock as "notifyLowStock",
  digest as "digest", notify_email as "notifyEmail", version as "version"`;

const store: Source = {
  async list() {
    const rows = await sql`select ${keys} from shop_settings limit 1`;   // one row: no search, filter or sort to honour
    return { rows, total: rows.length };
  },
  get: async () => (await sql`select ${keys} from shop_settings limit 1`)[0] ?? null,
  update: async (_id, patch, seen) => {
    const set = Object.fromEntries(Object.entries(patch).map(([key, value]) => [column[key as keyof typeof column], value]));
    const [row] = await sql`update shop_settings set ${sql(set)}, version = version + 1
      where version = ${seen?.version ?? sql`version`} returning ${keys}`;
    if (!row) throw staleRecord('shop');   // the row is another by now: change nothing
    return row;
  },
};
```

Keep one row. The module only calls `get("shop")` and `update("shop", patch, seen)`.
