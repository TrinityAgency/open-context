import type { AuditLabels } from './labels';

export const AUDIT_LABELS_DE: AuditLabels = {
  title: 'Änderungsprotokoll',
  group: 'Arbeitsbereich',
  text: 'Jede Änderung in dieser Verwaltung: wer was getan hat, und wann.',
  permRead: 'Änderungen in den Modulen ansehen, die jemand sehen darf',

  pageTitle: 'Änderungsprotokoll',
  pageText: 'Neueste zuerst. Eine Zeile entsteht, wenn eine Änderung durchgegangen ist; hier lässt sich nichts bearbeiten oder entfernen.',
  emptyTitle: 'Noch keine Änderungen',
  emptyText: 'Jede Erstattung, Bearbeitung und Einladung in dieser Verwaltung wird hier aufgeführt, mit Person und Zeitpunkt.',

  widgetLatest: 'Letzte Änderungen',
  latestEmpty: 'Noch keine Änderungen. Die letzten Änderungen in dieser Verwaltung erscheinen hier.',
  latestNote: (who, module) => `${who} in ${module}`,
};
