import {
  defineModule,
  type Action,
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
import { CUSTOMERS_LABELS, type CustomersLabels } from './labels';

export type CustomersOptions = {
  /** Where the customers live. Rows carry the fields listed in README.md. */
  source: Source;
  /** Replace single texts; the rest stay English. */
  labels?: Partial<CustomersLabels>;
};

const DAY = 86_400_000;
const SPAN: Record<Range, number> = { '7d': 7, '30d': 30, '90d': 90, '12m': 365 };

const text = (value: Value | undefined): string => (typeof value === 'string' ? value : '');
const num = (value: Value | undefined): number => (typeof value === 'number' ? value : 0);

async function everything(source: Source): Promise<readonly Row[]> {
  const rows: Row[] = [];
  for (let page = 1; ; page += 1) {
    const got = await source.list({ page, size: 500 });
    rows.push(...got.rows);
    if (got.rows.length === 0 || rows.length >= got.total) return rows;
  }
}

/** Before the first write of an action on several rows: every one is still as it was read, so a refusal leaves nothing half done. */
async function unchanged(source: Source, rows: readonly Row[]): Promise<void> {
  for (const row of rows) {
    if (JSON.stringify(await source.get(row.id)) !== JSON.stringify(row)) throw staleRecord(row.id);
  }
}

const sinceOf = (row: Row): number => Date.parse(text(row.since));
const ratio = (now: number, before: number): { delta?: number } => (before === 0 ? {} : { delta: (now - before) / before });

export function customers(options: CustomersOptions): AdminModule {
  const L: CustomersLabels = { ...CUSTOMERS_LABELS, ...options.labels };
  const { source } = options;
  const option = (value: string, label: string, tone?: Tone): Option => ({ value, label, ...(tone ? { tone } : {}) });

  const fields: readonly Field[] = [
    { key: 'name', label: L.fieldName, kind: 'person', sortable: true, edit: { required: true, maxLength: 80 } },
    { key: 'email', label: L.fieldEmail, kind: 'email', sortable: true, edit: { required: true, maxLength: 120 } },
    {
      key: 'kind', label: L.fieldKind, kind: 'status', filterable: true,
      options: [option('person', L.kindPerson), option('firm', L.kindFirm)], edit: { required: true },
    },
    { key: 'since', label: L.fieldSince, kind: 'date', sortable: true },
    { key: 'orders', label: L.fieldOrders, kind: 'number', sortable: true },
    { key: 'lifetime', label: L.fieldLifetime, kind: 'money', sortable: true },
    {
      key: 'status', label: L.fieldStatus, kind: 'status', filterable: true,
      options: [option('active', L.statusActive, 'good'), option('archived', L.statusArchived, 'neutral')],
    },
    {
      key: 'tags', label: L.fieldTags, kind: 'tags', filterable: true,
      options: [option('vip', L.tagVip), option('office', L.tagOffice), option('gift', L.tagGift), option('newsletter', L.tagNewsletter)],
      edit: {},
    },
    { key: 'notes', label: L.fieldNotes, kind: 'longtext', edit: { maxLength: 1000, help: L.notesHelp } },
  ];

  const form = ['name', 'email', 'kind', 'tags', 'notes'] as const;

  /** Another customer with this address? Matched exactly, ignoring case. */
  async function emailTakenBy(email: string, except?: string): Promise<boolean> {
    const found = await source.list({ search: email, size: 20 });
    return found.rows.some((row) => row.id !== except && text(row.email).toLowerCase() === email.toLowerCase());
  }

  const names = (rows: readonly Row[]): string => (rows.length <= 3 ? rows.map((row) => text(row.name)).join(', ') : `${rows.length} ${L.many}`);
  const listOf = (items: readonly string[], and: string): string => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} ${and} ${items[items.length - 1] ?? ''}`);
  const looksLikeEmail = (value: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

  const create: Action = {
    id: 'create', label: L.actionCreate, icon: 'plus', tone: 'primary', on: 'module', access: 'customers.create', needs: ['create'], input: form,
    async run(ctx): Promise<ActionResult> {
      const email = text(ctx.input.email).trim();
      if (!looksLikeEmail(email)) return { ok: false, message: L.errorEmail, fields: { email: L.errorEmail } };
      if (await emailTakenBy(email)) return { ok: false, message: L.errorEmailTaken, fields: { email: L.errorEmailTaken } };
      const name = text(ctx.input.name).trim();
      const made = await source.create!({
        name, email, kind: text(ctx.input.kind) || 'person', tags: ctx.input.tags ?? [], notes: text(ctx.input.notes),
        since: ctx.now.slice(0, 10), orders: 0, lifetime: 0, status: 'active',
      });
      return { ok: true, summary: L.summaryCreated(name), href: `/${made.id}` };
    },
  };

  const edit: Action = {
    id: 'edit', label: L.actionEdit, icon: 'edit', on: 'row', access: 'customers.edit', needs: ['update'], prefill: true, input: form,
    async run(ctx): Promise<ActionResult> {
      const row = ctx.rows[0];
      if (!row) return { ok: false, message: L.errorNothingChanged };
      // Only what the form sent, and only where it differs: an absent value is never written.
      const patch: Record<string, Value> = {};
      const changed: string[] = [];
      for (const field of fields.filter((one) => form.some((key) => key === one.key))) {
        const sent = ctx.input[field.key];
        if (sent === undefined) continue;
        const next = typeof sent === 'string' ? sent.trim() : sent;
        if (JSON.stringify(next) === JSON.stringify(row[field.key])) continue;
        patch[field.key] = next;
        changed.push(field.label);
      }
      if (changed.length === 0) return { ok: false, message: L.errorNothingChanged };
      if (typeof patch.email === 'string') {
        if (!looksLikeEmail(patch.email)) return { ok: false, message: L.errorEmail, fields: { email: L.errorEmail } };
        if (await emailTakenBy(patch.email, row.id)) return { ok: false, message: L.errorEmailTaken, fields: { email: L.errorEmailTaken } };
      }
      await source.update!(row.id, patch, row);
      return { ok: true, summary: L.summaryEdited(listOf(changed, L.and), text(row.name)) };
    },
  };

  const switchTo = (status: 'archived' | 'active', say: (names: string) => string): Pick<Action, 'run'> => ({
    async run(ctx): Promise<ActionResult> {
      await unchanged(source, ctx.rows);
      for (const row of ctx.rows) await source.update!(row.id, { status }, row);
      return { ok: true, summary: say(names(ctx.rows)) };
    },
  });

  const archive: Action = {
    id: 'archive', label: L.actionArchive, icon: 'archive', tone: 'danger', on: 'rows', access: 'customers.archive', needs: ['update'],
    when: { key: 'status', in: ['active'] }, confirm: { title: L.confirmArchiveTitle, text: L.confirmArchiveText },
    ...switchTo('archived', L.summaryArchived),
  };
  const restore: Action = {
    id: 'restore', label: L.actionRestore, icon: 'undo', on: 'rows', access: 'customers.archive', needs: ['update'],
    when: { key: 'status', in: ['archived'] },
    ...switchTo('active', L.summaryRestored),
  };

  return defineModule({
    id: 'customers',
    title: L.title,
    icon: 'users',
    group: L.group,
    text: L.text,
    access: {
      read: 'customers.read',
      permissions: [
        { id: 'customers.read', label: L.permRead },
        { id: 'customers.create', label: L.permCreate },
        { id: 'customers.edit', label: L.permEdit },
        { id: 'customers.archive', label: L.permArchive },
      ],
    },
    resource: { one: L.one, many: L.many, fields, titleKey: 'name', searchKeys: ['name', 'email'], source },
    pages: [
      {
        view: 'list', path: '', title: L.listTitle, text: L.listText,
        columns: ['name', 'email', 'kind', 'orders', 'lifetime', 'status', 'since'],
        sort: { key: 'name', dir: 'asc' },
        tabs: [
          { id: 'active', label: L.tabActive, where: { status: ['active'] } },
          { id: 'people', label: L.tabPeople, where: { status: ['active'], kind: ['person'] } },
          { id: 'firms', label: L.tabFirms, where: { status: ['active'], kind: ['firm'] } },
          { id: 'archived', label: L.tabArchived, where: { status: ['archived'] } },
        ],
        empty: { title: L.emptyTitle, text: L.emptyText },
      },
      {
        view: 'record', path: '/:id', title: L.recordTitle, statusKey: 'status',
        highlights: ['lifetime', 'orders', 'since'],
        sections: [
          { title: L.sectionContact, fields: ['email', 'kind', 'tags'] },
          { title: L.sectionNotes, fields: ['notes'] },
        ],
      },
    ],
    actions: [create, edit, archive, restore],
    widgets: [
      {
        id: 'new-customers', title: L.widgetNew, size: 's', weight: 20, href: '',
        async load(ctx): Promise<PanelData> {
          const rows = await everything(source);
          const end = Date.parse(ctx.now);
          const span = SPAN[ctx.range] * DAY;
          const count = (from: number, to: number): number => rows.filter((row) => sinceOf(row) > from && sinceOf(row) <= to).length;
          const value = count(end - span, end);
          const points = ctx.range === '12m' ? 12 : Math.min(SPAN[ctx.range], 30);
          const spark = Array<number>(points).fill(0);
          for (const row of rows) {
            const at = sinceOf(row);
            if (at > end - span && at <= end) {
              const index = Math.min(points - 1, Math.floor(((at - (end - span)) / span) * points));
              spark[index] = (spark[index] ?? 0) + 1;
            }
          }
          return { kind: 'stat', value, format: 'number', ...ratio(value, count(end - 2 * span, end - span)), compare: L.compareLabel, goodWhen: 'up', spark };
        },
      },
      {
        id: 'top-customers', title: L.widgetTop, size: 'm', weight: 21, href: '',
        async load(): Promise<PanelData> {
          const rows = (await everything(source)).filter((row) => row.status !== 'archived');
          rows.sort((a, b) => num(b.lifetime) - num(a.lifetime));
          return { kind: 'rank', format: 'money', items: rows.slice(0, 6).map((row) => ({ label: text(row.name), value: num(row.lifetime), note: L.topNote(num(row.orders)), href: `/${row.id}` })) };
        },
      },
    ],
  });
}
