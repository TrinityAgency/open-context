import {
  defineModule,
  type Action,
  type ActionContext,
  type ActionResult,
  type AdminModule,
  type Field,
  type Option,
  type PanelData,
  type Range,
  type Row,
  staleRecord,
  type Source,
  type Tone,
  type Value,
} from './admin-types';
import { ORDERS_LABELS, type OrdersLabels } from './labels';

export type OrdersOptions = {
  /** Where the orders live. Rows carry the fields listed in README.md. */
  source: Source;
  /** Replace single texts; the rest stay English. */
  labels?: Partial<OrdersLabels>;
};

const DAY = 86_400_000;
const SPAN: Record<Range, number> = { '7d': 7, '30d': 30, '90d': 90, '12m': 365 };

const text = (value: Value | undefined): string => (typeof value === 'string' ? value : '');
const num = (value: Value | undefined): number => (typeof value === 'number' ? value : 0);
const items = (value: Value | undefined): readonly Value[] => (Array.isArray(value) ? value : []);

async function everything(source: Source): Promise<readonly Row[]> {
  const rows: Row[] = [];
  for (let page = 1; ; page += 1) {
    const got = await source.list({ page, size: 500 });
    rows.push(...got.rows);
    if (got.rows.length === 0 || rows.length >= got.total) return rows;
  }
}

/** What an order has brought in: nothing until it is paid, and net of what was given back. */
const revenueOf = (row: Row): number => (row.payment === 'unpaid' ? 0 : num(row.total) - num(row.refunded));

const timeOf = (row: Row): number => Date.parse(text(row.placedAt));

/** Whole days: a period of 7 days is today and the six days before it, from midnight (UTC), and `to` is the end of today. */
const endOfToday = (now: string): number => (Math.floor(Date.parse(now) / DAY) + 1) * DAY;

function sumBetween(rows: readonly Row[], from: number, to: number, pick: (row: Row) => number): number {
  return rows.reduce((sum, row) => (timeOf(row) >= from && timeOf(row) < to ? sum + pick(row) : sum), 0);
}

function bucketed(rows: readonly Row[], from: number, span: number, count: number, pick: (row: Row) => number): number[] {
  const out = Array<number>(count).fill(0);
  for (const row of rows) {
    const at = timeOf(row);
    if (at < from || at >= from + span) continue;
    const index = Math.min(count - 1, Math.floor(((at - from) / span) * count));
    out[index] = (out[index] ?? 0) + pick(row);
  }
  return out;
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

const ratio = (now: number, before: number): { delta?: number } => (before === 0 ? {} : { delta: (now - before) / before });

export function orders(options: OrdersOptions): AdminModule {
  const L: OrdersLabels = { ...ORDERS_LABELS, ...options.labels };
  const { source } = options;

  const column = (key: string, label: string, kind: Field['kind']): Field => ({ key, label, kind });
  const option = (value: string, label: string, tone?: Tone): Option => ({ value, label, ...(tone ? { tone } : {}) });

  const channels: readonly Option[] = [
    option('search', L.channelSearch), option('direct', L.channelDirect), option('social', L.channelSocial), option('email', L.channelEmail),
  ];

  const fields: readonly Field[] = [
    { key: 'number', label: L.fieldNumber, kind: 'code', sortable: true },
    { key: 'customer', label: L.fieldCustomer, kind: 'person', ref: { module: 'customers', idKey: 'customerId' }, sortable: true },
    { key: 'customerId', label: L.fieldCustomerId, kind: 'code' },
    {
      key: 'items', label: L.fieldItems, kind: 'lines',
      columns: [column('product', L.columnProduct, 'text'), column('sku', L.columnSku, 'code'), column('qty', L.columnQty, 'number'), column('price', L.columnPrice, 'money'), column('amount', L.columnAmount, 'money')],
    },
    { key: 'total', label: L.fieldTotal, kind: 'money', sortable: true },
    { key: 'refunded', label: L.fieldRefunded, kind: 'money' },
    {
      key: 'payment', label: L.fieldPayment, kind: 'status', filterable: true, sortable: true,
      options: [option('unpaid', L.paymentUnpaid, 'warn'), option('paid', L.paymentPaid, 'good'), option('partlyRefunded', L.paymentPartlyRefunded, 'info'), option('refunded', L.paymentRefunded, 'neutral')],
    },
    {
      key: 'fulfilment', label: L.fieldFulfilment, kind: 'status', filterable: true, sortable: true,
      options: [option('unfulfilled', L.fulfilmentUnfulfilled, 'warn'), option('shipped', L.fulfilmentShipped, 'info'), option('delivered', L.fulfilmentDelivered, 'good'), option('returned', L.fulfilmentReturned, 'bad')],
    },
    { key: 'channel', label: L.fieldChannel, kind: 'status', filterable: true, options: channels },
    { key: 'placedAt', label: L.fieldPlacedAt, kind: 'datetime', sortable: true },
    { key: 'address', label: L.fieldAddress, kind: 'longtext' },
    { key: 'carrier', label: L.fieldCarrier, kind: 'text' },
    { key: 'tracking', label: L.fieldTracking, kind: 'code' },
    {
      key: 'history', label: L.fieldHistory, kind: 'lines',
      columns: [column('at', L.columnAt, 'datetime'), column('title', L.columnTitle, 'text'), column('text', L.columnText, 'text'), column('tone', L.columnTone, 'text')],
    },
  ];

  const entry = (at: string, title: string, note: string, tone: Tone): Value => ({ at, title, text: note, tone });
  const withHistory = (row: Row, added: Value): Value => [...items(row.history), added];
  const label = (row: Row): string => text(row.number);

  const newOrder: Action = {
    id: 'create', label: L.actionNew, icon: 'plus', tone: 'primary', on: 'module', access: 'orders.create', needs: ['create'],
    input: [
      { key: 'customer', label: L.fieldCustomer, kind: 'text', edit: { required: true, maxLength: 80 } },
      { key: 'customerId', label: L.fieldCustomerId, kind: 'code', edit: { required: true, maxLength: 40 } },
      { key: 'product', label: L.inputProduct, kind: 'text', edit: { required: true, maxLength: 80 } },
      { key: 'qty', label: L.inputQuantity, kind: 'number', edit: { required: true, min: 1, max: 999 } },
      { key: 'price', label: L.inputUnitPrice, kind: 'money', edit: { required: true, min: 1 } },
      { key: 'channel', label: L.fieldChannel, kind: 'status', options: channels, edit: { required: true } },
      { key: 'address', label: L.fieldAddress, kind: 'longtext', edit: { required: true, maxLength: 300 } },
    ],
    async run(ctx): Promise<ActionResult> {
      const money = moneyOf(ctx);
      const qty = num(ctx.input.qty);
      if (!Number.isInteger(qty) || qty < 1) return { ok: false, message: L.errorQuantity, fields: { qty: L.errorQuantity } };
      const total = qty * num(ctx.input.price);
      const all = await everything(source);
      const number = String(all.reduce((top, row) => Math.max(top, Number(row.number) || 0), 1000) + 1);
      const created = await source.create!({
        number,
        customer: text(ctx.input.customer),
        customerId: text(ctx.input.customerId),
        items: [{ product: text(ctx.input.product), sku: '', qty, price: num(ctx.input.price), amount: total }],
        total,
        refunded: 0,
        payment: 'unpaid',
        fulfilment: 'unfulfilled',
        channel: text(ctx.input.channel),
        placedAt: ctx.now,
        address: text(ctx.input.address),
        carrier: '',
        tracking: '',
        history: [entry(ctx.now, L.historyPlaced, channels.find((c) => c.value === text(ctx.input.channel))?.label ?? '', 'neutral')],
      });
      return { ok: true, summary: L.summaryCreated(number, text(ctx.input.customer), money(total)), href: `/${created.id}` };
    },
  };

  const ship: Action = {
    id: 'ship', label: L.actionShip, icon: 'truck', on: 'rows', access: 'orders.ship', needs: ['update'],
    when: [{ key: 'fulfilment', in: ['unfulfilled'] }, { key: 'payment', in: ['paid', 'partlyRefunded'] }],
    input: [
      { key: 'carrier', label: L.fieldCarrier, kind: 'text', edit: { required: true, maxLength: 60 } },
      { key: 'tracking', label: L.fieldTracking, kind: 'code', edit: { required: true, maxLength: 60 } },
    ],
    async run(ctx): Promise<ActionResult> {
      const carrier = text(ctx.input.carrier);
      const tracking = text(ctx.input.tracking);
      await unchanged(source, ctx.rows);
      for (const row of ctx.rows) {
        await source.update!(row.id, {
          fulfilment: 'shipped', carrier, tracking,
          history: withHistory(row, entry(ctx.now, L.historyShipped(carrier, tracking), ctx.user.name, 'info')),
        }, row);
      }
      return { ok: true, summary: L.summaryShipped(ctx.rows.map((row) => `${L.one} ${label(row)}`).join(', '), carrier) };
    },
  };

  const refund: Action = {
    id: 'refund', label: L.actionRefund, icon: 'undo', tone: 'danger', on: 'row', access: 'orders.refund', needs: ['update'],
    when: { key: 'payment', in: ['paid', 'partlyRefunded'] },
    confirm: { title: L.confirmRefundTitle, text: L.confirmRefundText },
    input: [
      { key: 'amount', label: L.inputRefundAmount, kind: 'money', edit: { required: true, min: 1 } },
      { key: 'reason', label: L.inputReason, kind: 'longtext', edit: { required: true, maxLength: 300 } },
    ],
    async run(ctx: ActionContext): Promise<ActionResult> {
      const row = ctx.rows[0];
      if (!row) return { ok: false, message: L.errorNothingToRefund };
      const money = moneyOf(ctx);
      const left = num(row.total) - num(row.refunded);
      const amount = num(ctx.input.amount);
      if (left <= 0) return { ok: false, message: L.errorNothingToRefund };
      if (amount > left) {
        const message = L.errorRefundTooMuch(money(left));
        return { ok: false, message, fields: { amount: message } };
      }
      const refunded = num(row.refunded) + amount;
      await source.update!(row.id, {
        refunded,
        payment: refunded >= num(row.total) ? 'refunded' : 'partlyRefunded',
        history: withHistory(row, entry(ctx.now, L.historyRefunded(money(amount)), L.historyRefundReason(text(ctx.input.reason)), 'warn')),
      }, row);
      return { ok: true, summary: L.summaryRefunded(money(amount), label(row), text(row.customer)) };
    },
  };

  const note: Action = {
    id: 'note', label: L.actionNote, icon: 'edit', on: 'row', access: 'orders.note', needs: ['update'],
    input: [{ key: 'note', label: L.inputNote, kind: 'longtext', edit: { required: true, maxLength: 500 } }],
    async run(ctx): Promise<ActionResult> {
      const row = ctx.rows[0];
      if (!row) return { ok: false, message: L.errorNothingToRefund };
      await source.update!(row.id, { history: withHistory(row, entry(ctx.now, L.historyNote, text(ctx.input.note), 'neutral')) }, row);
      return { ok: true, summary: L.summaryNoted(label(row)) };
    },
  };

  const buckets = (range: Range): number => (range === '12m' ? 12 : SPAN[range]);

  return defineModule({
    id: 'orders',
    title: L.title,
    icon: 'receipt',
    group: L.group,
    text: L.text,
    access: {
      read: 'orders.read',
      permissions: [
        { id: 'orders.read', label: L.permRead },
        { id: 'orders.create', label: L.permCreate },
        { id: 'orders.ship', label: L.permShip },
        { id: 'orders.refund', label: L.permRefund },
        { id: 'orders.note', label: L.permNote },
      ],
    },
    resource: { one: L.one, many: L.many, fields, titleKey: 'number', searchKeys: ['number', 'customer'], source },
    pages: [
      {
        view: 'list', path: '', title: L.listTitle, text: L.listText,
        columns: ['number', 'customer', 'total', 'payment', 'fulfilment', 'channel', 'placedAt'],
        sort: { key: 'placedAt', dir: 'desc' },
        tabs: [
          { id: 'all', label: L.tabAll },
          { id: 'toShip', label: L.tabToShip, where: { payment: ['paid', 'partlyRefunded'], fulfilment: ['unfulfilled'] } },
          { id: 'unpaid', label: L.tabUnpaid, where: { payment: ['unpaid'] } },
          { id: 'returned', label: L.tabReturned, where: { fulfilment: ['returned'] } },
        ],
        empty: { title: L.emptyTitle, text: L.emptyText },
      },
      {
        view: 'record', path: '/:id', title: L.recordTitle, statusKey: 'fulfilment',
        highlights: ['total', 'payment', 'placedAt'],
        sections: [
          { title: L.sectionItems, fields: ['items'] },
          { title: L.sectionPayment, fields: ['total', 'refunded', 'channel'] },
          { title: L.sectionDelivery, fields: ['address', 'carrier', 'tracking'], aside: true },
        ],
        historyKey: 'history',
      },
    ],
    actions: [newOrder, ship, refund, note],
    badge: async () => {
      const { total } = await source.list({ where: { payment: ['paid', 'partlyRefunded'], fulfilment: ['unfulfilled'] }, size: 1 });
      return total > 0 ? { value: total, label: L.badge, tone: 'warn' } : null;
    },
    widgets: [
      {
        id: 'revenue', title: L.widgetRevenue, size: 's', weight: 10, href: '', access: 'orders.read',
        async load(ctx): Promise<PanelData> {
          const rows = await everything(source);
          const end = endOfToday(ctx.now);
          const span = SPAN[ctx.range] * DAY;
          const value = sumBetween(rows, end - span, end, revenueOf);
          const before = sumBetween(rows, end - 2 * span, end - span, revenueOf);
          return { kind: 'stat', value, format: 'money', ...ratio(value, before), compare: L.comparePrevious, goodWhen: 'up', spark: bucketed(rows, end - span, span, buckets(ctx.range), revenueOf) };
        },
      },
      {
        id: 'orders', title: L.widgetOrders, size: 's', weight: 11, href: '',
        async load(ctx): Promise<PanelData> {
          const rows = await everything(source);
          const end = endOfToday(ctx.now);
          const span = SPAN[ctx.range] * DAY;
          const value = sumBetween(rows, end - span, end, () => 1);
          const before = sumBetween(rows, end - 2 * span, end - span, () => 1);
          return { kind: 'stat', value, format: 'number', ...ratio(value, before), compare: L.comparePrevious, goodWhen: 'up', spark: bucketed(rows, end - span, span, buckets(ctx.range), () => 1) };
        },
      },
      {
        id: 'average', title: L.widgetAverage, size: 's', weight: 12,
        async load(ctx): Promise<PanelData> {
          const rows = await everything(source);
          const end = endOfToday(ctx.now);
          const span = SPAN[ctx.range] * DAY;
          const average = (from: number, to: number): number => {
            const paid = rows.filter((row) => row.payment !== 'unpaid' && timeOf(row) >= from && timeOf(row) < to);
            return paid.length === 0 ? 0 : Math.round(paid.reduce((sum, row) => sum + num(row.total), 0) / paid.length);
          };
          const value = average(end - span, end);
          return { kind: 'stat', value, format: 'money', ...ratio(value, average(end - 2 * span, end - span)), compare: L.comparePrevious, goodWhen: 'up' };
        },
      },
      {
        id: 'revenue-by-day', title: L.widgetOverTime, size: 'xl', weight: 13, href: '',
        async load(ctx): Promise<PanelData> {
          const rows = await everything(source);
          const end = endOfToday(ctx.now);
          const span = SPAN[ctx.range] * DAY;
          const count = buckets(ctx.range);
          const dayFormat = new Intl.DateTimeFormat(ctx.locale, { month: 'short', day: 'numeric', timeZone: 'UTC' });
          const labels = Array.from({ length: count }, (_, i) => dayFormat.format(new Date(end - span + (i * span) / count + span / count / 2)));
          return {
            kind: 'area', labels, format: 'money',
            series: [
              { id: 'this', label: L.seriesThis, values: bucketed(rows, end - span, span, count, revenueOf) },
              { id: 'previous', label: L.seriesPrevious, values: bucketed(rows, end - 2 * span, span, count, revenueOf) },
            ],
          };
        },
      },
      {
        id: 'needs-a-look', title: L.widgetLook, size: 'm', weight: 14, href: '',
        async load(ctx): Promise<PanelData> {
          const rows = await everything(source);
          const money = moneyOf(ctx);
          const now = Date.parse(ctx.now);
          const found: { row: Row; days: number; why: string; tone: Tone }[] = [];
          for (const row of rows) {
            const days = Math.floor((now - timeOf(row)) / DAY);
            // A return is done with once its money is back.
            if (row.fulfilment === 'returned' && row.payment !== 'refunded') found.push({ row, days, why: L.lookReturned, tone: 'bad' });
            else if (row.payment === 'unpaid' && days >= 7) found.push({ row, days, why: L.lookUnpaid(days), tone: 'warn' });
            else if (row.payment === 'paid' && row.fulfilment === 'unfulfilled' && days >= 3) found.push({ row, days, why: L.lookWaiting(days), tone: 'warn' });
          }
          found.sort((a, b) => b.days - a.days);
          return {
            kind: 'records', empty: L.lookEmpty,
            items: found.slice(0, 5).map(({ row, why, tone }) => ({
              id: row.id, title: `${L.fieldNumber} ${label(row)}`, note: text(row.customer), value: money(num(row.total)), tone, toneLabel: why, href: `/${row.id}`,
            })),
          };
        },
      },
    ],
  });
}
