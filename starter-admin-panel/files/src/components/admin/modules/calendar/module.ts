import {
  defineModule,
  staleRecord,
  type Action,
  type ActionContext,
  type ActionResult,
  type AdminModule,
  type Context,
  type Field,
  type Option,
  type PanelData,
  type Row,
  type Source,
  type Tone,
  type Value,
} from './admin-types';
import { CALENDAR_LABELS, type CalendarLabels } from './labels';
import { refusalOf, type Refusal } from './refusal';

/** What can be booked: one choice that carries its length, "Assembly, 90 minutes". */
export type CalendarService = Option & {
  readonly minutes: number;
  /** Minutes blocked before and after it: set-up, the way there, clearing. A database that fixes them itself ignores these. */
  readonly before?: number;
  readonly after?: number;
  /** True: you go to the customer, so an area and an address are needed. */
  readonly visit?: boolean;
};

/** Who is booked, for what, and where you go. What is `retired` is no longer offered; appointments that hold it keep its name. */
export type CalendarLists = {
  readonly people: readonly Option[];
  readonly services: readonly CalendarService[];
  readonly areas: readonly Option[];
};

export type CalendarOptions = Partial<CalendarLists> & {
  /** Where the appointments live. Rows carry the fields listed in README.md. It may bring its lists along, as the sample does. */
  source: Source & Partial<CalendarLists>;
  /** The hours a week and a day draw (default 8 to 18). What lies outside them is drawn all the same. */
  hours?: { readonly from: number; readonly to: number };
  /** Replace single texts; the rest stay English. `fieldPerson: 'Technician'` names your people as you do. */
  labels?: Partial<CalendarLabels>;
};

const MINUTE = 60_000;
const DAY = 86_400_000;
/** The appointments that take time: what was declined, cancelled or never answered takes none. */
const TAKES_TIME = ['held', 'confirmed', 'completed', 'no_show'] as const;
const FELL_THROUGH = ['declined', 'expired', 'cancelled'] as const;
/** The most a panel reads: a day or the open requests of one house. */
const MANY = 500;

const text = (value: Value | undefined): string => (typeof value === 'string' ? value : '');
const num = (value: Value | undefined): number => (typeof value === 'number' ? value : 0);
const at = (value: Value | undefined): number => Date.parse(text(value));
const iso = (ms: number): string => new Date(ms).toISOString();

/** "Tue, 16 Jun, 10:00", by the clock of this admin. */
const moment = (ctx: Context, value: string): string =>
  new Intl.DateTimeFormat(ctx.locale, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: ctx.timeZone }).format(new Date(value));
const clock = (ctx: Context, value: string): string =>
  new Intl.DateTimeFormat(ctx.locale, { hour: '2-digit', minute: '2-digit', timeZone: ctx.timeZone }).format(new Date(value));
/** The day a moment lies on, by the clock of this admin. */
const dayOf = (ctx: Context, value: string): string =>
  new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: ctx.timeZone }).format(new Date(value));

/** Before the first write of an action on several rows: every one is still as it was read, so a refusal leaves nothing half done. */
async function unchanged(source: Source, rows: readonly Row[]): Promise<void> {
  for (const row of rows) {
    if (JSON.stringify(await source.get(row.id)) !== JSON.stringify(row)) throw staleRecord(row.id);
  }
}

export function calendar(options: CalendarOptions): AdminModule {
  const L: CalendarLabels = { ...CALENDAR_LABELS, ...options.labels };
  const { source, hours } = options;
  const people = options.people ?? source.people ?? [];
  const services = options.services ?? source.services ?? [];
  const areas = options.areas ?? source.areas ?? [];

  const option = (value: string, label: string, tone?: Tone): Option => ({ value, label, ...(tone ? { tone } : {}) });
  const labelOf = (list: readonly Option[], value: Value | undefined): string => list.find((one) => one.value === value)?.label ?? text(value);
  const plain = ({ value, label, retired }: Option): Option => ({ value, label, ...(retired ? { retired } : {}) });
  const offered = (list: readonly Option[]): boolean => list.some((one) => !one.retired);
  const states: readonly Option[] = [
    option('held', L.statusHeld, 'warn'), option('confirmed', L.statusConfirmed, 'good'), option('completed', L.statusCompleted, 'neutral'), option('no_show', L.statusNoShow, 'bad'),
    option('declined', L.statusDeclined, 'neutral'), option('expired', L.statusExpired, 'neutral'), option('cancelled', L.statusCancelled, 'neutral'),
  ];

  /** A choice from a list. Without the list it is the word that the row holds. */
  const choice = (key: string, label: string, list: readonly Option[], edit: Field['edit']): Field =>
    list.length > 0 ? { key, label, kind: 'status', filterable: true, options: list.map(plain), edit: edit ?? {} } : { key, label, kind: 'text' };

  const start: Field = { key: 'start', label: L.fieldStart, kind: 'datetime', sortable: true, edit: { required: true } };
  const phone: Field = { key: 'phone', label: L.fieldPhone, kind: 'phone', edit: { maxLength: 32, help: L.helpPhone } };
  const email: Field = { key: 'email', label: L.fieldEmail, kind: 'email', edit: { maxLength: 120 } };
  const address: Field = { key: 'address', label: L.fieldAddress, kind: 'text', edit: { maxLength: 300, help: L.helpAddress } };

  const fields: readonly Field[] = [
    { key: 'customer', label: L.fieldCustomer, kind: 'person', ref: { module: 'customers', idKey: 'customerId' }, sortable: true, edit: { required: true, maxLength: 80 } },
    { key: 'customerId', label: L.fieldCustomerId, kind: 'code' },
    phone,
    email,
    address,
    choice('area', L.fieldArea, areas, { help: L.helpArea }),
    choice('service', L.fieldService, services, { required: true }),
    choice('person', L.fieldPerson, people, { required: true }),
    start,
    { key: 'end', label: L.fieldEnd, kind: 'datetime' },
    { key: 'before', label: L.fieldBefore, kind: 'number', unit: L.unitMinutes },
    { key: 'after', label: L.fieldAfter, kind: 'number', unit: L.unitMinutes },
    { key: 'status', label: L.fieldStatus, kind: 'status', filterable: true, sortable: true, options: states },
    { key: 'until', label: L.fieldUntil, kind: 'datetime', sortable: true },
    { key: 'cancelledBy', label: L.fieldCancelledBy, kind: 'status', options: [option('customer', L.byCustomer), option('business', L.byBusiness)] },
  ];

  /* ── Refusals ─────────────────────────────────────────────────────────────────────────────────────────────────── */

  type Wish = { readonly id?: string; readonly person: string; readonly service: string; readonly start: string; readonly end: string; readonly before: number; readonly after: number };

  /** Who has the time already. The source decides; this only finds out whom to name, and says less when it finds nobody. */
  async function taken(ctx: Context, wish: Wish): Promise<string> {
    const name = labelOf(people, wish.person);
    const [from, to] = [at(wish.start) - wish.before * MINUTE, at(wish.end) + wish.after * MINUTE];
    const near = await source
      .list({ where: { person: [wish.person], status: ['held', 'confirmed'] }, between: { key: 'start', from: iso(from - DAY).slice(0, 10), to: iso(to + DAY).slice(0, 10) }, size: MANY })
      .catch(() => ({ rows: [] as readonly Row[] }));
    const blocked = (row: Row): readonly [number, number] => [at(row.start) - num(row.before) * MINUTE, at(row.end) + num(row.after) * MINUTE];
    const other = near.rows.find((row) => row.id !== wish.id && blocked(row)[0] < to && blocked(row)[1] > from);
    if (!other) return L.errorTaken(name);
    const [since, until] = blocked(other);
    return L.errorTakenBy(name, text(other.customer), clock(ctx, iso(since)), clock(ctx, iso(until)));
  }

  /** The sentence for a refusal, and the field it belongs to. */
  async function refused(ctx: Context, why: Refusal, wish: Wish, where: 'start' | 'area'): Promise<ActionResult> {
    if (why === 'again') return { ok: false, message: L.errorAgain };
    if (why === 'refused') return { ok: false, message: L.errorRefused };
    if (why === 'withdrawn') return wrong('service', L.errorWithdrawn(labelOf(services, wish.service)));
    if (why === 'cannot') {
      const message = L.errorCannot(labelOf(people, wish.person), labelOf(services, wish.service));
      return { ok: false, message, fields: { person: message } };
    }
    const message = why === 'taken' ? await taken(ctx, wish) : L.errorTravel(labelOf(people, wish.person));
    return { ok: false, message, fields: { [where]: message } };
  }

  /** Runs one write of the source. Its refusal is an answer; everything else it throws goes on to the kit. */
  async function attempt(ctx: Context, wish: Wish, where: 'start' | 'area', write: () => Promise<Row>): Promise<{ ok: true; row: Row } | { ok: false; answer: ActionResult }> {
    try {
      return { ok: true, row: await write() };
    } catch (error) {
      const why = refusalOf(error);
      if (!why) throw error;
      return { ok: false, answer: await refused(ctx, why, wish, where) };
    }
  }

  const wrong = (key: string, message: string): ActionResult => ({ ok: false, message, fields: { [key]: message } });
  const named = (ctx: Context, row: Row): string => L.named(text(row.customer), moment(ctx, text(row.start)));
  const all = (ctx: Context, rows: readonly Row[]): string => (rows.length <= 3 ? rows.map((row) => named(ctx, row)).join('; ') : `${rows.length} ${L.many}`);
  const has = (row: Row, ctx: Context): boolean => at(row.start) <= Date.parse(ctx.now);
  /** A number as it is stored: what was pasted may hold a tab or a space that does not break. */
  const numberOf = (value: Value | undefined): string => text(value).replace(/\s+/g, ' ').trim();
  /** What is wrong with the ways to reach the customer, or null. One of the two is enough. */
  const unreachable = (number: string, mail: string): ActionResult | null => {
    if (!number && !mail) return wrong('phone', L.errorReach);
    return number && number.replace(/\D/g, '').length < 5 ? wrong('phone', L.errorPhone) : null;
  };

  /* ── Actions ──────────────────────────────────────────────────────────────────────────────────────────────────── */

  const make: Action = {
    id: 'create', label: L.actionNew, icon: 'plus', tone: 'primary', on: 'module', access: 'calendar.create', needs: ['create'],
    input: ['customer', 'phone', 'email', 'service', 'person', 'start', ...(areas.length > 0 ? ['area'] : []), 'address'],
    async run(ctx): Promise<ActionResult> {
      const service = services.find((one) => one.value === ctx.input.service);
      if (!service) return wrong('service', L.errorCannot(labelOf(people, ctx.input.person), text(ctx.input.service)));
      const [number, mail] = [numberOf(ctx.input.phone), text(ctx.input.email)];
      const lost = unreachable(number, mail);
      if (lost) return lost;
      if (at(ctx.input.start) <= Date.parse(ctx.now)) return wrong('start', L.errorPast);
      if (service.visit && areas.length > 0 && !text(ctx.input.area)) return wrong('area', L.errorArea);
      if (service.visit && !text(ctx.input.address)) return wrong('address', L.errorAddress);
      const from = iso(at(ctx.input.start));
      const wish: Wish = { person: text(ctx.input.person), service: service.value, start: from, end: iso(at(from) + service.minutes * MINUTE), before: service.before ?? 0, after: service.after ?? 0 };
      const values = {
        customer: text(ctx.input.customer), customerId: null, phone: number, email: mail,
        // At your own place nobody needs to know where the customer lives.
        address: service.visit ? text(ctx.input.address) : '', area: service.visit ? text(ctx.input.area) || null : null,
        ...wish, status: 'confirmed', until: null, cancelledBy: null,
      };
      const done = await attempt(ctx, wish, 'start', () => source.create!(values));
      if (!done.ok) return done.answer;
      return { ok: true, summary: L.summaryNew(values.customer, moment(ctx, from), labelOf(people, wish.person)), href: `/${done.row.id}` };
    },
  };

  /** Writes the same on every row, after all of them were looked at: a refusal leaves nothing half done. */
  const onAll = async (ctx: ActionContext, refuse: (row: Row) => string | null, patch: Readonly<Record<string, Value>>, summary: (who: string) => string): Promise<ActionResult> => {
    for (const row of ctx.rows) {
      const message = refuse(row);
      if (message) return { ok: false, message };
    }
    await unchanged(source, ctx.rows);
    for (const [i, row] of ctx.rows.entries()) {
      try {
        await source.update!(row.id, patch, row);
      } catch (error) {
        // Refused before anything was written is an answer. After the first one it is for the kit, which looks what has changed.
        if (i > 0 || !refusalOf(error)) throw error;
        return { ok: false, message: L.errorRefused };
      }
    }
    return { ok: true, summary: summary(all(ctx, ctx.rows)) };
  };

  const accept: Action = {
    id: 'accept', label: L.actionAccept, icon: 'check', tone: 'primary', on: 'rows', access: 'calendar.answer', needs: ['update'],
    when: { key: 'status', in: ['held'] },
    run: (ctx) => onAll(ctx, (row) => (at(row.until) <= Date.parse(ctx.now) ? L.errorLapsed(text(row.customer)) : null), { status: 'confirmed' }, L.summaryAccepted),
  };

  const decline: Action = {
    id: 'decline', label: L.actionDecline, icon: 'close', tone: 'danger', on: 'rows', access: 'calendar.answer', needs: ['update'],
    when: { key: 'status', in: ['held'] },
    confirm: { title: L.confirmDeclineTitle, text: L.confirmDeclineText },
    run: (ctx) => onAll(ctx, () => null, { status: 'declined' }, L.summaryDeclined),
  };

  const move: Action = {
    id: 'move', label: L.actionMove, icon: 'clock', on: 'row', access: 'calendar.move', needs: ['update'], prefill: true,
    when: { key: 'status', in: ['confirmed'] },
    input: ['start', ...(people.length > 0 ? ['person'] : [])],
    async run(ctx): Promise<ActionResult> {
      const row = ctx.rows[0];
      if (!row) return { ok: false, message: L.errorSamePlace };
      if (has(row, ctx)) return { ok: false, message: L.errorBegun(text(row.customer)) };
      const from = ctx.input.start === undefined ? text(row.start) : iso(at(ctx.input.start));
      const who = ctx.input.person === undefined ? text(row.person) : text(ctx.input.person);
      if (at(from) === at(row.start) && who === row.person) return { ok: false, message: L.errorSamePlace };
      if (at(from) <= Date.parse(ctx.now)) return wrong('start', L.errorPast);
      const wish: Wish = { id: row.id, person: who, service: text(row.service), start: from, end: iso(at(from) + at(row.end) - at(row.start)), before: num(row.before), after: num(row.after) };
      const done = await attempt(ctx, wish, 'start', () => source.update!(row.id, { start: wish.start, end: wish.end, person: who }, row));
      if (!done.ok) return done.answer;
      return { ok: true, summary: L.summaryMoved(text(row.customer), moment(ctx, from), labelOf(people, who)) };
    },
  };

  const relocate: Action = {
    id: 'address', label: L.actionAddress, icon: 'edit', on: 'row', access: 'calendar.edit', needs: ['update'], prefill: true,
    when: { key: 'status', in: ['held', 'confirmed'] },
    input: [...(areas.length > 0 ? ['area'] : []), 'address', 'phone', 'email'],
    async run(ctx): Promise<ActionResult> {
      const row = ctx.rows[0];
      if (!row) return { ok: false, message: L.errorSamePlace };
      // A number or a mail that was cleared arrives as null; stored it is an empty text.
      const patch: Record<string, Value> = { ...ctx.input };
      if ('phone' in patch) patch.phone = numberOf(patch.phone);
      if ('email' in patch) patch.email = text(patch.email);
      const after = { ...row, ...patch };
      const service = services.find((one) => one.value === row.service);
      // Something that is on no list any more was a visit when it has an area.
      const visit = service ? (service.visit ?? false) : text(row.area) !== '';
      if (service && !visit && (text(ctx.input.address) || text(ctx.input.area))) return wrong(text(ctx.input.address) ? 'address' : 'area', L.errorOurPlace);
      const lost = unreachable(text(after.phone), text(after.email));
      if (lost) return lost;
      if (visit && areas.length > 0 && !text(after.area)) return wrong('area', L.errorArea);
      if (visit && !text(after.address)) return wrong('address', L.errorAddress);
      const wish: Wish = { id: row.id, person: text(row.person), service: text(row.service), start: text(row.start), end: text(row.end), before: num(row.before), after: num(row.after) };
      const done = await attempt(ctx, wish, 'area', () => source.update!(row.id, patch, row));
      if (!done.ok) return done.answer;
      // Whom it is about, not where they live: the trail is read by more people than the calendar.
      return { ok: true, summary: L.summaryAddress(text(row.customer)) };
    },
  };

  const cancel: Action = {
    id: 'cancel', label: L.actionCancel, icon: 'trash', tone: 'danger', on: 'row', access: 'calendar.cancel', needs: ['update'],
    when: { key: 'status', in: ['held', 'confirmed'] },
    confirm: { title: L.confirmCancelTitle, text: L.confirmCancelText },
    input: [{ key: 'cancelledBy', label: L.fieldCancelledBy, kind: 'status', options: [option('customer', L.byCustomer), option('business', L.byBusiness)], edit: { required: true } }],
    async run(ctx): Promise<ActionResult> {
      const row = ctx.rows[0];
      if (!row) return { ok: false, message: L.errorSamePlace };
      if (has(row, ctx)) return { ok: false, message: L.errorBegun(text(row.customer)) };
      const by = text(ctx.input.cancelledBy);
      const answer = await onAll(ctx, () => null, { status: 'cancelled', cancelledBy: by }, () => '');
      if (!answer.ok) return answer;
      return { ok: true, summary: L.summaryCancelled(text(row.customer), moment(ctx, text(row.start)), by === 'customer') };
    },
  };

  const notYet = (ctx: Context) => (row: Row): string | null => (has(row, ctx) ? null : L.errorNotYet(text(row.customer)));
  const done: Action = {
    id: 'done', label: L.actionDone, icon: 'check', on: 'rows', access: 'calendar.close', needs: ['update'],
    when: { key: 'status', in: ['confirmed'] },
    run: (ctx) => onAll(ctx, notYet(ctx), { status: 'completed' }, L.summaryDone),
  };
  const noShow: Action = {
    id: 'no-show', label: L.actionNoShow, icon: 'flag', on: 'rows', access: 'calendar.close', needs: ['update'],
    when: { key: 'status', in: ['confirmed'] },
    run: (ctx) => onAll(ctx, notYet(ctx), { status: 'no_show' }, L.summaryNoShow),
  };

  /* ── What waits and what is today ─────────────────────────────────────────────────────────────────────────────── */

  /** The requests that can still be answered, the nearest deadline first. */
  const requests = async (ctx: Context): Promise<readonly Row[]> => {
    const { rows } = await source.list({ where: { status: ['held'] }, sort: { key: 'until', dir: 'asc' }, size: MANY });
    return rows.filter((row) => at(row.until) > Date.parse(ctx.now)).sort((a, b) => at(a.until) - at(b.until));
  };

  return defineModule({
    id: 'calendar',
    title: L.title,
    icon: 'calendar',
    group: L.group,
    text: L.text,
    access: {
      read: 'calendar.read',
      permissions: [
        { id: 'calendar.read', label: L.permRead },
        { id: 'calendar.create', label: L.permCreate },
        { id: 'calendar.answer', label: L.permAnswer },
        { id: 'calendar.move', label: L.permMove },
        { id: 'calendar.edit', label: L.permEdit },
        { id: 'calendar.cancel', label: L.permCancel },
        { id: 'calendar.close', label: L.permClose },
      ],
    },
    resource: { one: L.one, many: L.many, fields, titleKey: 'customer', searchKeys: ['customer', 'phone', 'email'], noteKey: 'start', source },
    pages: [
      {
        view: 'calendar', path: '', title: L.calendarTitle, text: L.calendarText,
        spans: ['week', 'day', 'month'], ...(hours ? { hours } : {}),
        startKey: 'start', endKey: 'end', titleKey: 'customer', toneKey: 'status',
        ...(people.length > 0 ? { laneKey: 'person' } : {}),
        blockedFromKey: 'before', blockedToKey: 'after', meta: ['address', 'phone', 'email', 'service'],
        waiting: { key: 'status', in: ['held'] },
        where: { status: [...TAKES_TIME] },
      },
      {
        view: 'list', path: '/all', title: L.listTitle, text: L.listText,
        columns: ['customer', 'start', 'service', 'person', 'status', 'until'],
        sort: { key: 'start', dir: 'desc' },
        tabs: [
          { id: 'requests', label: L.tabRequests, where: { status: ['held'] }, sort: { key: 'until', dir: 'asc' } },
          { id: 'ahead', label: L.tabAhead, where: { status: ['confirmed'] }, sort: { key: 'start', dir: 'asc' } },
          { id: 'done', label: L.tabDone, where: { status: ['completed', 'no_show'] } },
          { id: 'fell-through', label: L.tabFellThrough, where: { status: [...FELL_THROUGH] } },
          { id: 'all', label: L.tabAll },
        ],
        empty: { title: L.emptyTitle, text: L.emptyText },
      },
      {
        view: 'record', path: '/:id', title: L.recordTitle, statusKey: 'status',
        highlights: ['start', 'service', 'person'],
        sections: [
          { title: L.sectionVisit, fields: ['customer', 'address', 'area', 'phone', 'email'] },
          { title: L.sectionTime, fields: ['end', 'before', 'after', 'until', 'cancelledBy'], aside: true },
        ],
      },
    ],
    // Without somebody to book and something to book there is nothing to make.
    actions: [...(offered(people) && offered(services) ? [make] : []), accept, decline, move, relocate, done, noShow, cancel],
    widgets: [
      {
        id: 'today', title: L.widgetToday, size: 'l', weight: 12, href: '',
        async load(ctx): Promise<PanelData> {
          const today = dayOf(ctx, ctx.now);
          // A day more on both sides: the source cuts days in UTC, this admin has a clock of its own.
          const day = Date.parse(`${today}T00:00:00Z`);
          const { rows } = await source.list({ where: { status: [...TAKES_TIME] }, between: { key: 'start', from: iso(day - DAY).slice(0, 10), to: iso(day + DAY).slice(0, 10) }, sort: { key: 'start', dir: 'asc' }, size: MANY });
          const here = rows.filter((row) => dayOf(ctx, text(row.start)) === today).sort((a, b) => at(a.start) - at(b.start));
          return {
            kind: 'records', empty: L.widgetTodayEmpty,
            items: here.map((row) => {
              const state = states.find((one) => one.value === row.status);
              return {
                id: row.id, title: text(row.customer), value: clock(ctx, text(row.start)), href: `/${row.id}`,
                note: [labelOf(people, row.person), labelOf(services, row.service)].filter(Boolean).join(', '),
                ...(state?.tone ? { tone: state.tone } : {}), ...(state ? { toneLabel: state.label } : {}),
              };
            }),
          };
        },
      },
      {
        id: 'requests', title: L.widgetRequests, size: 'l', weight: 11, href: '/all?tab=requests',
        async load(ctx): Promise<PanelData> {
          return {
            kind: 'records', empty: L.widgetRequestsEmpty,
            items: (await requests(ctx)).slice(0, 8).map((row) => ({
              id: row.id, title: text(row.customer), value: moment(ctx, text(row.start)), href: `/${row.id}`,
              note: L.answerBy(moment(ctx, text(row.until))), tone: 'warn' as const, toneLabel: L.statusHeld,
            })),
          };
        },
      },
    ],
    async badge(ctx) {
      const count = (await requests(ctx)).length;
      return count > 0 ? { value: count, label: L.badge(count), tone: 'warn' } : null;
    },
  });
}
