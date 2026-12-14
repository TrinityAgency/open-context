import { CONDUCTOR_LABELS_DE } from './conductor/labels.de';
import type { AdminLabels } from './labels';
import { SHELL_LABELS_DE } from './shell/labels.de';
import { VIEW_LABELS_DE } from './views/labels.de';

export const ADMIN_LABELS_DE: AdminLabels = {
  today: 'Heute',
  yesterday: 'Gestern',
  justNow: 'gerade eben',
  ...CONDUCTOR_LABELS_DE,
  ...SHELL_LABELS_DE,
  ...VIEW_LABELS_DE,
};
