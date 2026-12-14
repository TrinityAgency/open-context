/** Every text the audit module shows. Pass `labels` to `audit()` to replace single ones; labels.de.ts is the German set. */
export type AuditLabels = {
  title: string;
  group: string;
  text: string;
  permRead: string;

  pageTitle: string;
  pageText: string;
  emptyTitle: string;
  emptyText: string;

  widgetLatest: string;
  latestEmpty: string;
  latestNote: (who: string, module: string) => string;
};

export const AUDIT_LABELS: AuditLabels = {
  title: 'Audit trail',
  group: 'Workspace',
  text: 'Every change made in this admin: who did what, and when.',
  permRead: 'View changes in the modules they may see',

  pageTitle: 'Audit trail',
  pageText: 'Newest first. A line is written when a change has gone through; nothing here can be edited or removed.',
  emptyTitle: 'No changes yet',
  emptyText: 'Every refund, edit and invitation made in this admin will be listed here with who made it and when.',

  widgetLatest: 'Latest changes',
  latestEmpty: 'No changes yet. The latest changes made in this admin will be listed here.',
  latestNote: (who, module) => `${who} in ${module}`,
};
