'use client';

import type { CSSProperties } from 'react';

import type { Range } from '../admin-types';
import { Chart } from '../charts';
import type { PanelSpec, ScreenOf } from '../frame';
import { useAdmin } from '../ui/context';
import { Icon } from '../ui/icon';
import { Empty } from '../ui/primitives';
import { packRows, packStrip, type Place } from './pack';

const RANGES: Range[] = ['7d', '30d', '90d', '12m'];

type Block = { kind: 'strip'; panels: PanelSpec[] } | { kind: 'panel'; panel: PanelSpec };

/** Small figures that follow each other are one instrument with one frame, not a card each. */
function blocks(panels: readonly PanelSpec[]): Block[] {
  const out: Block[] = [];
  for (const panel of panels) {
    const before = out.at(-1);
    if (panel.size === 's' && panel.data.kind === 'stat') {
      if (before?.kind === 'strip') before.panels.push(panel);
      else out.push({ kind: 'strip', panels: [panel] });
    } else out.push({ kind: 'panel', panel });
  }
  return out;
}

/** The overview and every metrics page: a board of panels over one period. */
export function PanelsView({ screen }: { screen: ScreenOf<'overview'> | ScreenOf<'metrics'> }) {
  const { labels } = useAdmin();
  const overview = screen.view === 'overview';
  if (screen.panels.length === 0) {
    return <div className="border-y border-adm-line"><Empty title={overview ? labels.panelNone : labels.panelNoneMetrics} text={overview ? labels.panelNoneText : labels.panelNoneMetricsText} /></div>;
  }
  const board = blocks(screen.panels);
  const spans = packRows(board.map((block) => (block.kind === 'strip' ? (block.panels.length > 1 ? 'full' : 's') : block.panel.size)));
  // The first figure leads the page; every other one is set smaller.
  const lead = screen.panels.find((panel) => panel.data.kind === 'stat');
  return (
    <div className="@container border-t border-adm-line">
      <RangeBar range={screen.range} ranges={overview ? RANGES : screen.ranges} />
      <div className="adm-sheet">
        {board.map((block, i) => {
          const at = { middle: spans.middle[i], wide: spans.wide[i] };
          if (block.kind === 'panel') return <Panel key={`${block.panel.module?.id ?? ''}.${block.panel.id}`} panel={block.panel} overview={overview} at={at} />;
          const n = block.panels.length;
          const [narrow, middle, wide] = [packStrip(n, 2), packStrip(n, 4), packStrip(n, 6)];
          return (
            <div key={`strip.${i}`} className={`grid grid-cols-[repeat(60,minmax(0,1fr))] gap-px !bg-adm-line ${PLACE}`} style={placed(at)}>
              {block.panels.map((panel, p) => (
                <Panel
                  key={`${panel.module?.id ?? ''}.${panel.id}`}
                  panel={panel}
                  overview={overview}
                  strip
                  lead={panel === lead && i === 0}
                  at={{
                    narrow: narrow[p],
                    middle: inside(middle[p], at.middle),
                    wide: inside(wide[p], at.wide),
                  }}
                />
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}

type At = { narrow?: Place; middle?: Place; wide?: Place };

const PLACE = '[grid-column:span_var(--narrow)] @xl:[grid-column:span_var(--middle)] @4xl:[grid-column:span_var(--wide)]';
/** --pl and --pr are the padding in force, for a list that reaches the panel's edges. */
const EDGE = '[--pl:16px] [--pr:16px] @xl:[--pl:var(--middle-left)] @xl:[--pr:var(--middle-right)] @4xl:[--pl:var(--wide-left)] @4xl:[--pr:var(--wide-right)]';

/** The widths of one cell for the three layouts, and the page's gutter (24 px) where it stands at an edge. */
const placed = ({ narrow, middle, wide }: At) =>
  ({
    '--narrow': narrow?.span ?? 12,
    '--middle': middle?.span ?? 12,
    '--wide': wide?.span ?? 12,
    '--middle-left': middle?.left ? '24px' : '16px',
    '--middle-right': middle?.right ? '24px' : '16px',
    '--wide-left': wide?.left ? '24px' : '16px',
    '--wide-right': wide?.right ? '24px' : '16px',
  }) as CSSProperties;

/** A cell of a strip is at the edge of the page only where the strip itself is. */
const inside = (cell: Place | undefined, strip: Place | undefined): Place | undefined =>
  cell && { span: cell.span, left: cell.left && strip?.left !== false, right: cell.right && strip?.right !== false };

function Panel({ panel, overview, lead, strip, at }: { panel: PanelSpec; overview: boolean; lead?: boolean; strip?: boolean; at: At }) {
  const { Link } = useAdmin();
  const stat = panel.data.kind === 'stat';
  return (
    <section aria-label={panel.title} className={`relative flex min-w-0 flex-col bg-adm-surface py-4 pr-(--pr) pl-(--pl) ${stat ? 'gap-3' : 'gap-4'} ${PLACE} ${EDGE}`} style={placed(at)}>
      <header className="flex min-w-0 items-baseline gap-2">
        <h2 className={`min-w-0 truncate ${stat ? 'text-[13px] leading-5 font-medium text-adm-body' : 'font-adm-heading text-[14px] leading-5 font-semibold text-adm-ink'}`}>
          {panel.href ? (
            <Link href={panel.href} className="group/head inline-flex max-w-full items-center gap-1 hover:underline hover:decoration-adm-line-strong hover:underline-offset-[3px]">
              <span className="truncate">{panel.title}</span>
              <Icon name="arrow-right" size={12} className="opacity-0 transition-opacity duration-100 group-hover/head:opacity-100" />
            </Link>
          ) : panel.title}
        </h2>
        {overview && panel.module ? <span className={`ml-auto truncate text-[12px] text-adm-muted ${stat ? 'hidden @4xl:block' : ''}`}>{panel.module.title}</span> : null}
      </header>
      {panel.data.kind === 'failed' ? (
        <div className="flex flex-1 items-start gap-2 text-adm-body">
          <Icon name="alert" size={14} className="mt-[3px] text-adm-bad" />
          <p>{panel.data.message}</p>
        </div>
      ) : (
        <Chart title={panel.title} size={panel.size} data={panel.data} lead={lead} strip={strip} />
      )}
    </section>
  );
}

const DAYS: Record<Range, number> = { '7d': 7, '30d': 30, '90d': 90, '12m': 365 };

/** Which period the board shows, in dates, and the switch that changes it. */
function RangeBar({ range, ranges }: { range: Range; ranges: readonly Range[] }) {
  const { labels, format, frame, setQuery } = useAdmin();
  const long: Record<Range, string> = { '7d': labels.range7d, '30d': labels.range30d, '90d': labels.range90d, '12m': labels.range12m };
  const short: Record<Range, string> = { '7d': labels.rangeShort7d, '30d': labels.rangeShort30d, '90d': labels.rangeShort90d, '12m': labels.rangeShort12m };
  const from = new Date(new Date(frame.now).getTime() - (DAYS[range] - 1) * 86_400_000).toISOString();
  return (
    <div className="flex items-center min-h-12 justify-between gap-3 px-4 py-2 @xl:px-6">
      <p className="min-w-0 truncate text-[12px] text-adm-muted">{range === '12m' ? format.date(from) : format.dateShort(from)} – {format.date(frame.now)}</p>
      {ranges.length > 1 ? (
        <div role="group" aria-label={labels.rangeLabel} className="flex shrink-0 rounded-adm border border-adm-line-strong p-px">
          {ranges.map((r) => (
            <button
              key={r}
              type="button"
              aria-pressed={r === range}
              onClick={() => setQuery({ range: r })}
              className={`h-7 rounded-[calc(var(--adm-radius)-1px)] px-2.5 text-[12px] font-medium pointer-coarse:h-10 pointer-coarse:px-3 ${r === range ? 'bg-adm-sunk text-adm-ink' : 'text-adm-muted hover:text-adm-ink'}`}
            >
              <span className="hidden @xl:inline">{long[r]}</span>
              <span className="@xl:hidden"><span aria-hidden="true">{short[r]}</span><span className="adm-sr">{long[r]}</span></span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
