import { CONDUCTOR_LABELS, type ConductorLabels } from './conductor/labels';
import { SHELL_LABELS, type ShellLabels } from './shell/labels';
import { VIEW_LABELS, type ViewLabels } from './views/labels';

type BaseLabels = { today: string; yesterday: string; justNow: string };

/** Every text the kit itself shows. Pass `labels` to a host to replace single ones; labels.de.ts is the German set. */
export type AdminLabels = BaseLabels & ConductorLabels & ShellLabels & ViewLabels;

export const ADMIN_LABELS: AdminLabels = {
  today: 'Today',
  yesterday: 'Yesterday',
  justNow: 'just now',
  ...CONDUCTOR_LABELS,
  ...SHELL_LABELS,
  ...VIEW_LABELS,
};
