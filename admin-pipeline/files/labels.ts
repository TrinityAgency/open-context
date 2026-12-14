/** Every text the pipeline module shows. Pass `labels` to `pipeline()` to replace single ones; labels.de.ts is the German set. */
export type PipelineLabels = {
  title: string;
  group: string;
  text: string;

  permRead: string;
  permCreate: string;
  permMove: string;

  one: string;
  many: string;

  fieldTitle: string;
  fieldCompany: string;
  fieldCustomerId: string;
  fieldValue: string;
  fieldStage: string;
  fieldOwner: string;
  fieldNextStep: string;
  fieldCloseDate: string;
  fieldLostReason: string;
  fieldHistory: string;
  columnAt: string;
  columnTitle: string;
  columnText: string;
  columnTone: string;

  stageLead: string;
  stageQualified: string;
  stageProposal: string;
  stageNegotiation: string;
  stageWon: string;
  stageLost: string;

  boardTitle: string;
  boardText: string;
  listTitle: string;
  listText: string;
  calendarTitle: string;
  calendarText: string;
  recordTitle: string;
  tabAll: string;
  tabOpen: string;
  tabWon: string;
  tabLost: string;
  emptyTitle: string;
  emptyText: string;
  sectionDeal: string;

  actionCreate: string;
  actionMove: string;
  actionLose: string;
  inputLostReason: string;
  inputLostReasonHelp: string;
  confirmLoseTitle: string;
  confirmLoseText: string;

  errorSameStage: string;
  errorLostReason: string;

  summaryCreated: (title: string, company: string) => string;
  summaryMoved: (title: string, from: string, to: string) => string;
  summaryLost: (title: string, reason: string) => string;
  historyCreated: string;
  historyMoved: (to: string) => string;
  historyLost: (reason: string) => string;

  widgetOpen: string;
  widgetStages: string;
  openCompare: (count: number) => string;
};

export const PIPELINE_LABELS: PipelineLabels = {
  title: 'Pipeline',
  group: 'Sales',
  text: 'Deals with firms and offices, from first contact to won or lost.',

  permRead: 'View the pipeline',
  permCreate: 'Create deals',
  permMove: 'Move deals between stages',

  one: 'deal',
  many: 'deals',

  fieldTitle: 'Deal',
  fieldCompany: 'Company',
  fieldCustomerId: 'Customer ID',
  fieldValue: 'Value',
  fieldStage: 'Stage',
  fieldOwner: 'Owner',
  fieldNextStep: 'Next step',
  fieldCloseDate: 'Expected close',
  fieldLostReason: 'Why it was lost',
  fieldHistory: 'History',
  columnAt: 'When',
  columnTitle: 'What happened',
  columnText: 'Details',
  columnTone: 'Tone',

  stageLead: 'Lead',
  stageQualified: 'Qualified',
  stageProposal: 'Proposal',
  stageNegotiation: 'Negotiation',
  stageWon: 'Won',
  stageLost: 'Lost',

  boardTitle: 'Pipeline',
  boardText: 'Drag a deal to its next stage. Each column adds up the value of its deals.',
  listTitle: 'All deals',
  listText: 'Every deal in one list, soonest close first.',
  calendarTitle: 'Close dates',
  calendarText: 'When each deal is expected to close.',
  recordTitle: 'Deal',
  tabAll: 'All',
  tabOpen: 'Open',
  tabWon: 'Won',
  tabLost: 'Lost',
  emptyTitle: 'No deals here',
  emptyText: 'Deals show up here once someone adds one. Won and lost deals stay on their own tabs.',
  sectionDeal: 'Deal',

  actionCreate: 'New deal',
  actionMove: 'Move to stage',
  actionLose: 'Mark as lost',
  inputLostReason: 'Why was it lost?',
  inputLostReasonHelp: 'Needed when a deal moves to Lost. It helps the next person who talks to this company.',
  confirmLoseTitle: 'Mark this deal as lost?',
  confirmLoseText: 'The deal leaves the open pipeline and its expected value no longer counts. You can move it back to another stage later.',

  errorSameStage: 'The deal is already in this stage.',
  errorLostReason: 'Say why the deal was lost.',

  summaryCreated: (title, company) => `Created the deal ${title} with ${company}`,
  summaryMoved: (title, from, to) => `Moved ${title} from ${from} to ${to}`,
  summaryLost: (title, reason) => `Marked ${title} as lost: ${reason}`,
  historyCreated: 'Deal created',
  historyMoved: (to) => `Moved to ${to}`,
  historyLost: (reason) => `Lost: ${reason}`,

  widgetOpen: 'Open pipeline',
  widgetStages: 'Deals by stage',
  openCompare: (count) => `${count} open deals`,
};
