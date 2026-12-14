'use client';

import type { PanelData, PanelSize } from '../admin-types';
import { BarChart } from './bar-chart';
import { Funnel, Heat, Meter, Rank, Records, Split, Stat } from './parts';
import { TimeChart } from './time-chart';

/** About how wide a panel's drawing is before it is measured: the board at 1040 px, less the padding. */
const GUESS: Record<PanelSize, number> = { s: 228, m: 314, l: 488, xl: 660, full: 1008 };

/** Draws what a panel loaded. `title` names the drawing for a screen reader. */
export function Chart({ title, size, data, lead, strip }: { title: string; size: PanelSize; data: PanelData; /** The one figure the eye should meet first. */ lead?: boolean; strip?: boolean }) {
  const guess = GUESS[size];
  const minHeight = size === 'full' || size === 'xl' ? 224 : 184;
  switch (data.kind) {
    case 'stat': return <Stat data={data} lead={lead} strip={strip} />;
    case 'area':
    case 'line': return <TimeChart title={title} data={data} guess={guess} minHeight={minHeight} />;
    case 'bars': return <BarChart title={title} data={data} guess={guess} minHeight={minHeight} />;
    case 'split': return <Split title={title} data={data} />;
    case 'rank': return <Rank data={data} />;
    case 'funnel': return <Funnel title={title} data={data} />;
    case 'heat': return <Heat title={title} data={data} guess={guess} />;
    case 'meter': return <Meter title={title} data={data} />;
    case 'records': return <Records data={data} />;
  }
}
