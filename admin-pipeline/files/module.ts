import {
  defineModule,
  type Action,
  type ActionContext,
  type ActionResult,
  type AdminModule,
  type Field,
  type Option,
  type PanelData,
  type Row,
  type Source,
  type Tone,
  type Value,
} from './admin-types';
import { PIPELINE_LABELS, type PipelineLabels } from './labels';

export type PipelineOptions = {
  /** Where the deals live. Rows carry the fields listed in README.md. */
  source: Source;
  /** Replace single texts; the rest stay English. */
  labels?: Partial<PipelineLabels>;
};

const STAGES = ['lead', 'qualified', 'proposal', 'negotiation', 'won', 'lost'] as const;
const OPEN = ['lead', 'qualified', 'proposal', 'negotiation'] as const;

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

export function pipeline(options: PipelineOptions): AdminModule {
  const L: PipelineLabels = { ...PIPELINE_LABELS, ...options.labels };
  const { source } = options;
  const option = (value: string, label: string, tone?: Tone): Option => ({ value, label, ...(tone ? { tone } : {}) });
  const column = (key: string, label: string, kind: Field['kind']): Field => ({ key, label, kind });

  const stages: readonly Option[] = [
    option('lead', L.stageLead, 'neutral'),
    option('qualified', L.stageQualified, 'info'),
    option('proposal', L.stageProposal, 'info'),
    option('negotiation', L.stageNegotiation, 'warn'),
    option('won', L.stageWon, 'good'),
    option('lost', L.stageLost, 'bad'),
  ];
  const stageLabel = (value: string): string => stages.find((s) => s.value === value)?.label ?? value;

  const lostReason: Field = { key: 'lostReason', label: L.fieldLostReason, kind: 'text', edit: { maxLength: 300, help: L.inputLostReasonHelp } };

  const fields: readonly Field[] = [
    { key: 'title', label: L.fieldTitle, kind: 'text', sortable: true, edit: { required: true, maxLength: 120 } },
    { key: 'company', label: L.fieldCompany, kind: 'text', ref: { module: 'customers', idKey: 'customerId' }, sortable: true, edit: { required: true, maxLength: 120 } },
    { key: 'customerId', label: L.fieldCustomerId, kind: 'code' },
    { key: 'value', label: L.fieldValue, kind: 'money', sortable: true, edit: { required: true, min: 0 } },
    { key: 'stage', label: L.fieldStage, kind: 'status', filterable: true, sortable: true, options: stages, edit: { required: true } },
    { key: 'owner', label: L.fieldOwner, kind: 'person', filterable: false, sortable: true, edit: { maxLength: 80 } },
    { key: 'nextStep', label: L.fieldNextStep, kind: 'text', edit: { maxLength: 200 } },
    { key: 'closeDate', label: L.fieldCloseDate, kind: 'date', sortable: true, edit: { required: true } },
    lostReason,
    {
      key: 'history', label: L.fieldHistory, kind: 'lines',
      columns: [column('at', L.columnAt, 'datetime'), column('title', L.columnTitle, 'text'), column('text', L.columnText, 'text'), column('tone', L.columnTone, 'text')],
    },
  ];

  const entry = (at: string, title: string, note: string, tone: Tone): Value => ({ at, title, text: note, tone });

  /** The one place a stage changes: the board's drop and the Lost button both come here. */
  async function setStage(ctx: ActionContext, to: string): Promise<ActionResult> {
    const row = ctx.rows[0];
    if (!row) return { ok: false, message: L.errorSameStage };
    const from = text(row.stage);
    if (from === to) return { ok: false, message: L.errorSameStage, fields: { stage: L.errorSameStage } };
    if (!STAGES.some((s) => s === to)) return { ok: false, message: L.errorSameStage, fields: { stage: L.errorSameStage } };
    const reason = text(ctx.input.lostReason).trim();
    if (to === 'lost' && reason === '') return { ok: false, message: L.errorLostReason, fields: { lostReason: L.errorLostReason } };
    const closed = to === 'won' || to === 'lost';
    await source.update!(row.id, {
      stage: to,
      lostReason: to === 'lost' ? reason : '',
      ...(closed ? { closeDate: ctx.now.slice(0, 10) } : {}),
      history: [...items(row.history), to === 'lost' ? entry(ctx.now, L.historyLost(reason), ctx.user.name, 'bad') : entry(ctx.now, L.historyMoved(stageLabel(to)), ctx.user.name, to === 'won' ? 'good' : 'info')],
    }, row);
    return { ok: true, summary: to === 'lost' ? L.summaryLost(text(row.title), reason) : L.summaryMoved(text(row.title), stageLabel(from), stageLabel(to)) };
  }

  const create: Action = {
    id: 'create', label: L.actionCreate, icon: 'plus', tone: 'primary', on: 'module', access: 'pipeline.create', needs: ['create'],
    input: ['title', 'company', 'value', 'closeDate', 'owner', 'nextStep'],
    async run(ctx): Promise<ActionResult> {
      const title = text(ctx.input.title).trim();
      const company = text(ctx.input.company).trim();
      const made = await source.create!({
        title, company, customerId: null, value: num(ctx.input.value), stage: 'lead', owner: text(ctx.input.owner) || ctx.user.name,
        nextStep: text(ctx.input.nextStep), closeDate: text(ctx.input.closeDate), lostReason: '',
        history: [entry(ctx.now, L.historyCreated, ctx.user.name, 'neutral')],
      });
      return { ok: true, summary: L.summaryCreated(title, company), href: `/${made.id}` };
    },
  };

  const move: Action = {
    id: 'move', label: L.actionMove, icon: 'arrow-right', on: 'row', access: 'pipeline.move', needs: ['update'], input: ['stage', lostReason],
    run: (ctx) => setStage(ctx, text(ctx.input.stage)),
  };

  const lose: Action = {
    id: 'lose', label: L.actionLose, icon: 'close', tone: 'danger', on: 'row', access: 'pipeline.move', needs: ['update'],
    when: { key: 'stage', in: OPEN },
    confirm: { title: L.confirmLoseTitle, text: L.confirmLoseText },
    input: [{ ...lostReason, edit: { required: true, maxLength: 300, help: L.inputLostReasonHelp }, label: L.inputLostReason }],
    run: (ctx) => setStage(ctx, 'lost'),
  };

  return defineModule({
    id: 'pipeline',
    title: L.title,
    icon: 'board',
    group: L.group,
    text: L.text,
    access: {
      read: 'pipeline.read',
      permissions: [
        { id: 'pipeline.read', label: L.permRead },
        { id: 'pipeline.create', label: L.permCreate },
        { id: 'pipeline.move', label: L.permMove },
      ],
    },
    resource: { one: L.one, many: L.many, fields, titleKey: 'title', searchKeys: ['title', 'company', 'owner'], source },
    pages: [
      {
        view: 'board', path: '', title: L.boardTitle, text: L.boardText,
        groupBy: 'stage', card: { title: 'title', meta: ['value', 'company', 'closeDate'], person: 'owner' }, sum: 'value', moveAction: 'move',
      },
      {
        view: 'list', path: '/all', title: L.listTitle, text: L.listText,
        columns: ['title', 'company', 'value', 'stage', 'owner', 'closeDate', 'nextStep'],
        sort: { key: 'closeDate', dir: 'asc' },
        tabs: [
          { id: 'all', label: L.tabAll },
          { id: 'open', label: L.tabOpen, where: { stage: [...OPEN] } },
          { id: 'won', label: L.tabWon, where: { stage: ['won'] } },
          { id: 'lost', label: L.tabLost, where: { stage: ['lost'] } },
        ],
        empty: { title: L.emptyTitle, text: L.emptyText },
      },
      { view: 'calendar', path: '/calendar', title: L.calendarTitle, text: L.calendarText, startKey: 'closeDate', titleKey: 'title', toneKey: 'stage' },
      {
        view: 'record', path: '/:id', title: L.recordTitle, statusKey: 'stage',
        highlights: ['value', 'closeDate', 'owner'],
        sections: [{ title: L.sectionDeal, fields: ['company', 'nextStep', 'lostReason'] }],
        historyKey: 'history',
      },
    ],
    actions: [create, move, lose],
    widgets: [
      {
        id: 'open-pipeline', title: L.widgetOpen, size: 's', weight: 40, href: '',
        async load(): Promise<PanelData> {
          const rows = (await everything(source)).filter((row) => OPEN.some((s) => s === row.stage));
          return { kind: 'stat', value: rows.reduce((sum, row) => sum + num(row.value), 0), format: 'money', compare: L.openCompare(rows.length) };
        },
      },
      {
        id: 'stages', title: L.widgetStages, size: 'm', weight: 41, href: '/all',
        async load(): Promise<PanelData> {
          // A deal that reached a stage has passed every stage before it; lost deals are not counted.
          const rows = (await everything(source)).filter((row) => row.stage !== 'lost');
          const reached = (index: number): number => rows.filter((row) => STAGES.indexOf(text(row.stage) as (typeof STAGES)[number]) >= index).length;
          return { kind: 'funnel', steps: STAGES.slice(0, 5).map((stage, index) => ({ label: stageLabel(stage), value: reached(index) })) };
        },
      },
    ],
  });
}
