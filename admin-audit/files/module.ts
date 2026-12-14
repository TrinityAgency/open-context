import { defineModule, type AdminModule, type PanelData } from './admin-types';
import { AUDIT_LABELS, type AuditLabels } from './labels';

export type AuditOptions = {
  /** Replace single texts; the rest stay English. */
  labels?: Partial<AuditLabels>;
};

/** The audit trail has no rows of its own: the admin writes it after every action and this module only reads it. */
export function audit(options: AuditOptions = {}): AdminModule {
  const L: AuditLabels = { ...AUDIT_LABELS, ...options.labels };

  return defineModule({
    id: 'audit',
    title: L.title,
    icon: 'shield',
    group: L.group,
    text: L.text,
    access: { read: 'audit.read', permissions: [{ id: 'audit.read', label: L.permRead }] },
    pages: [{ view: 'feed', path: '', title: L.pageTitle, text: L.pageText, empty: { title: L.emptyTitle, text: L.emptyText } }],
    widgets: [
      {
        id: 'latest-changes', title: L.widgetLatest, size: 'm', weight: 60, href: '',
        async load(ctx): Promise<PanelData> {
          const when = new Intl.DateTimeFormat(ctx.locale, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'UTC' });
          const { rows } = await ctx.admin.trail.list({ sort: { key: 'at', dir: 'desc' }, size: 6 });
          return {
            kind: 'records', empty: L.latestEmpty,
            items: rows.map((entry) => ({
              id: entry.id, title: entry.summary, note: L.latestNote(entry.userName, entry.moduleTitle), value: when.format(new Date(entry.at)), tone: entry.tone,
            })),
          };
        },
      },
    ],
  });
}
