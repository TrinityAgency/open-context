import {
  defineModule,
  type Action,
  type ActionResult,
  type AdminModule,
  type Field,
  type Option,
  type PanelData,
  type Row,
  staleRecord,
  type Source,
  type Tone,
  type Value,
} from './admin-types';
import { INVENTORY_LABELS, type InventoryLabels } from './labels';

export type InventoryOptions = {
  /** Where the products live. Rows carry the fields listed in README.md. */
  source: Source;
  /** Replace single texts; the rest stay English. */
  labels?: Partial<InventoryLabels>;
};

const text = (value: Value | undefined): string => (typeof value === 'string' ? value : '');
const num = (value: Value | undefined): number => (typeof value === 'number' ? value : 0);
const series = (value: Value | undefined): readonly Value[] => (Array.isArray(value) ? value : []);

async function everything(source: Source): Promise<readonly Row[]> {
  const rows: Row[] = [];
  for (let page = 1; ; page += 1) {
    const got = await source.list({ page, size: 500 });
    rows.push(...got.rows);
    if (got.rows.length === 0 || rows.length >= got.total) return rows;
  }
}

/** How this admin writes money, from the context: the same as the page. */
function moneyOf(ctx: { readonly locale: string; readonly currency: string }): (minor: number) => string {
  const format = new Intl.NumberFormat(ctx.locale, { style: 'currency', currency: ctx.currency });
  const digits = format.resolvedOptions().maximumFractionDigits ?? 2;
  return (minor) => format.format(minor / 10 ** digits);
}

/** Before the first write of an action on several rows: every one is still as it was read, so a refusal leaves nothing half done. */
async function unchanged(source: Source, rows: readonly Row[]): Promise<void> {
  for (const row of rows) {
    if (JSON.stringify(await source.get(row.id)) !== JSON.stringify(row)) throw staleRecord(row.id);
  }
}

/** The status follows the stock: none is out, at or under the reorder point is low. */
export const statusFor = (stock: number, reorderPoint: number): 'in' | 'low' | 'out' => (stock <= 0 ? 'out' : stock <= reorderPoint ? 'low' : 'in');

export function inventory(options: InventoryOptions): AdminModule {
  const L: InventoryLabels = { ...INVENTORY_LABELS, ...options.labels };
  const { source } = options;
  const option = (value: string, label: string, tone?: Tone): Option => ({ value, label, ...(tone ? { tone } : {}) });

  const fields: readonly Field[] = [
    { key: 'product', label: L.fieldProduct, kind: 'text', sortable: true },
    { key: 'sku', label: L.fieldSku, kind: 'code', sortable: true },
    {
      key: 'category', label: L.fieldCategory, kind: 'status', filterable: true,
      options: [option('lamps', L.categoryLamps), option('desks', L.categoryDesks), option('seating', L.categorySeating), option('storage', L.categoryStorage), option('accessories', L.categoryAccessories)],
    },
    { key: 'price', label: L.fieldPrice, kind: 'money', sortable: true, edit: { required: true, min: 1 } },
    { key: 'stock', label: L.fieldStock, kind: 'progress', max: 'fullLevel', unit: L.unitPieces, sortable: true },
    { key: 'fullLevel', label: L.fieldFullLevel, kind: 'number', unit: L.unitPieces },
    { key: 'reorderPoint', label: L.fieldReorderPoint, kind: 'number', unit: L.unitPieces },
    { key: 'onOrder', label: L.fieldOnOrder, kind: 'number', unit: L.unitPieces },
    {
      key: 'status', label: L.fieldStatus, kind: 'status', filterable: true, sortable: true,
      options: [option('in', L.statusIn, 'good'), option('low', L.statusLow, 'warn'), option('out', L.statusOut, 'bad')],
    },
    { key: 'trend', label: L.fieldTrend, kind: 'trend' },
  ];

  const names = (rows: readonly Row[]): string => (rows.length <= 3 ? rows.map((row) => text(row.product)).join(', ') : `${rows.length} ${L.many}`);

  const adjust: Action = {
    id: 'adjust', label: L.actionAdjust, icon: 'refresh', on: 'row', access: 'inventory.adjust', needs: ['update'],
    input: [
      { key: 'change', label: L.inputChange, kind: 'number', unit: L.unitPieces, edit: { required: true, min: -100_000, max: 100_000, help: L.inputChangeHelp } },
      { key: 'reason', label: L.inputReason, kind: 'text', edit: { maxLength: 200 } },
    ],
    async run(ctx): Promise<ActionResult> {
      const row = ctx.rows[0];
      if (!row) return { ok: false, message: L.errorNoChange };
      const change = Math.trunc(num(ctx.input.change));
      if (change === 0) return { ok: false, message: L.errorNoChange, fields: { change: L.errorNoChange } };
      const stock = num(row.stock);
      if (stock + change < 0) {
        const message = L.errorBelowZero(stock);
        return { ok: false, message, fields: { change: message } };
      }
      const now = stock + change;
      await source.update!(row.id, {
        stock: now,
        status: statusFor(now, num(row.reorderPoint)),
        onOrder: Math.max(0, num(row.onOrder) - Math.max(change, 0)),
        trend: [...series(row.trend).slice(1), now],
      }, row);
      return { ok: true, summary: L.summaryAdjusted(text(row.product), change > 0 ? `+${change}` : String(change), now) };
    },
  };

  const reorder: Action = {
    id: 'reorder', label: L.actionReorder, icon: 'send', on: 'rows', access: 'inventory.reorder', needs: ['update'],
    when: { key: 'status', in: ['low', 'out'] },
    confirm: { title: L.confirmReorderTitle, text: L.confirmReorderText },
    async run(ctx): Promise<ActionResult> {
      await unchanged(source, ctx.rows);
      let units = 0;
      for (const row of ctx.rows) {
        const missing = Math.max(0, num(row.fullLevel) - num(row.stock));
        units += missing;
        await source.update!(row.id, { onOrder: missing }, row);
      }
      return { ok: true, summary: L.summaryReordered(units, names(ctx.rows)) };
    },
  };

  const price: Action = {
    id: 'price', label: L.actionPrice, icon: 'tag', on: 'row', access: 'inventory.price', needs: ['update'], prefill: true, input: ['price'],
    async run(ctx): Promise<ActionResult> {
      const row = ctx.rows[0];
      if (!row) return { ok: false, message: L.errorNoChange };
      const next = num(ctx.input.price);
      if (next === num(row.price)) return { ok: false, message: L.errorSamePrice, fields: { price: L.errorSamePrice } };
      await source.update!(row.id, { price: next }, row);
      const money = moneyOf(ctx);
      return { ok: true, summary: L.summaryPrice(text(row.product), money(num(row.price)), money(next)) };
    },
  };

  return defineModule({
    id: 'inventory',
    title: L.title,
    icon: 'box',
    group: L.group,
    text: L.text,
    access: {
      read: 'inventory.read',
      permissions: [
        { id: 'inventory.read', label: L.permRead },
        { id: 'inventory.adjust', label: L.permAdjust },
        { id: 'inventory.reorder', label: L.permReorder },
        { id: 'inventory.price', label: L.permPrice },
      ],
    },
    resource: { one: L.one, many: L.many, fields, titleKey: 'product', searchKeys: ['product', 'sku'], source },
    pages: [
      {
        view: 'list', path: '', title: L.listTitle, text: L.listText,
        columns: ['product', 'sku', 'category', 'price', 'stock', 'status', 'trend'],
        sort: { key: 'product', dir: 'asc' },
        tabs: [
          { id: 'all', label: L.tabAll },
          { id: 'low', label: L.tabLow, where: { status: ['low'] } },
          { id: 'out', label: L.tabOut, where: { status: ['out'] } },
        ],
        empty: { title: L.emptyTitle, text: L.emptyText },
      },
      {
        view: 'record', path: '/:id', title: L.recordTitle, statusKey: 'status',
        highlights: ['stock', 'price', 'onOrder'],
        sections: [
          { title: L.sectionStock, fields: ['stock', 'reorderPoint', 'fullLevel', 'trend'] },
          { title: L.sectionDetails, fields: ['sku', 'category', 'price'], aside: true },
        ],
      },
    ],
    actions: [adjust, reorder, price],
    widgets: [
      {
        id: 'low-stock', title: L.widgetLow, size: 'm', weight: 30, href: '',
        async load(): Promise<PanelData> {
          const rows = (await everything(source)).filter((row) => row.status === 'low' || row.status === 'out');
          rows.sort((a, b) => num(a.stock) - num(b.stock) || text(a.product).localeCompare(text(b.product)));
          return {
            kind: 'records', empty: L.lowEmpty,
            items: rows.slice(0, 6).map((row) => ({
              id: row.id, title: text(row.product), note: text(row.sku), value: L.lowLeft(num(row.stock)),
              tone: row.status === 'out' ? 'bad' : 'warn', toneLabel: row.status === 'out' ? L.toneOut : L.toneLow, href: `/${row.id}`,
            })),
          };
        },
      },
    ],
  });
}
