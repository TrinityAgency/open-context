import type { Panel, Range } from '../admin-types';
import type { Address, PanelSpec } from '../frame';
import type { House, Installed, Visit } from './house';
import { insideHref, linkPanel } from './links';

export const RANGES: readonly Range[] = ['7d', '30d', '90d', '12m'];

/** The range asked for, if it is offered; otherwise 30 days, or the first one offered. */
export function readRange(query: Address['query'], offered: readonly Range[]): Range {
  return offered.find((range) => range === query.range) ?? offered.find((range) => range === '30d') ?? offered[0] ?? '30d';
}

/** One panel with its data. A panel that fails says so in its own place; the page around it stands. */
export async function loadPanel(house: House, visit: Visit, installed: Installed, panel: Panel, range: Range): Promise<PanelSpec> {
  const { id, title, size } = panel;
  const href = insideHref(visit, installed, panel.href);
  const head = { id, title, size, ...(href !== undefined && { href }) };
  try {
    return { ...head, data: linkPanel(visit, installed, await panel.load({ ...visit.ctx, range })) };
  } catch (error) {
    console.error(`[admin] ${installed.module.id}: the panel "${title}" could not be loaded`, error);
    return { ...head, data: { kind: 'failed', message: house.labels.panelFailed } };
  }
}

/** The overview's panels: every widget of every module this user may read, lightest first. */
export function loadOverview(house: House, visit: Visit, range: Range): Promise<PanelSpec[]> {
  const widgets = visit.modules
    .flatMap((installed) => (installed.module.widgets ?? []).map((widget) => ({ installed, widget })))
    .filter(({ widget }) => !widget.access || visit.can(widget.access))
    .sort((a, b) => (a.widget.weight ?? 50) - (b.widget.weight ?? 50));
  return Promise.all(widgets.map(async ({ installed, widget }) => {
    const { id, title, icon } = installed.module;
    const panel = await loadPanel(house, visit, installed, widget, range);
    return { ...panel, id: `${id}.${panel.id}`, module: { id, title, icon } };
  }));
}
