'use client';

import { useCallback, useEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react';

import type { Field, FieldKind } from '../admin-types';
import type { ActionSpec, ScreenOf, ScreenRow } from '../frame';
import { useActionDesk } from '../ui/action-desk';
import { ActionMenu } from '../ui/action-menu';
import { Cell, cellText, isFigure } from '../ui/cell';
import { useAdmin } from '../ui/context';
import { Icon } from '../ui/icon';
import { Menu } from '../ui/menu';
import { Button, buttonClass, Empty, IconButton } from '../ui/primitives';
import { ActionRow, allowedRows } from './actions';
import { Check } from './check';
import { FilterChips, FilterMenus, useFilters } from './filters';
import { lettersOn } from './keys';
import { say } from './say';
import { SearchBox } from './search-box';

/** The narrowest a column may get, and what it takes of the room that is left. Figures are as wide as they are. */
const WIDTH: Record<FieldKind, [number, string]> = {
  text: [120, '1.2fr'], longtext: [160, '2fr'], number: [72, 'max-content'], money: [88, 'max-content'], percent: [72, 'max-content'],
  date: [96, 'max-content'], datetime: [112, 'max-content'], status: [88, 'max-content'], person: [128, '1fr'], tags: [128, '1fr'],
  boolean: [64, 'max-content'], progress: [112, 'max-content'], trend: [84, 'max-content'], email: [152, '1.2fr'], phone: [112, 'max-content'],
  url: [136, '1fr'], code: [88, 'max-content'], lines: [72, 'max-content'],
};
/** The first column names the row: words get the most room, a number or a code no more than it needs. */
const named = (field: Field): boolean => field.kind === 'text' || field.kind === 'person' || field.kind === 'longtext';
const leastOf = (field: Field, index: number): number => (index === 0 && named(field) ? 176 : WIDTH[field.kind][0]);
const mostOf = (field: Field, index: number, fields: readonly Field[]): string => {
  if (index > 0) return WIDTH[field.kind][1];
  // Someone has to take the room that is left, or the rows would end before the edge.
  return named(field) ? '2fr' : fields.slice(1).some((other) => WIDTH[other.kind][1].endsWith('fr')) ? 'max-content' : '1fr';
};
const GAP = 16;
const GUTTER = 24;
const PICK = 16;
const MENU = 32;

type ListScreen = ScreenOf<'list'>;

export function ListView({ screen }: { screen: ListScreen }) {
  const { address, labels, format, pending, setQuery } = useAdmin();
  const desk = useActionDesk();
  const { resource, rows, page } = screen;
  const moduleId = screen.module?.id ?? '';
  const many = resource.many;

  const fields = page.columns.flatMap((key) => resource.fields.find((field) => field.key === key) ?? []);
  const { filters, active, set, clear } = useFilters(resource.fields);
  const words = address.query.q ?? '';
  const bulk = screen.rowActions.filter((action) => action.on === 'rows');

  /* ── Selection ── */
  const [marked, setMarked] = useState<ReadonlySet<string>>(new Set());
  const anchor = useRef<number | null>(null);
  const shift = useRef(false);
  // Only what is on the page counts: a row that a filter took away must not be acted on unseen.
  const selected = rows.filter((row) => marked.has(row.row.id));
  const mark = (index: number, on: boolean) => {
    const from = shift.current && anchor.current !== null ? anchor.current : index;
    const next = new Set(selected.map((row) => row.row.id));
    for (const row of rows.slice(Math.min(from, index), Math.max(from, index) + 1)) {
      if (on) next.add(row.row.id);
      else next.delete(row.row.id);
    }
    anchor.current = index;
    shift.current = false;
    setMarked(next);
  };

  /* ── Keys ── */
  const body = useRef<HTMLTableSectionElement | null>(null);
  const focusRow = useCallback((index: number) => {
    const all = body.current?.rows;
    if (!all?.length) return;
    const row = all[Math.min(all.length - 1, Math.max(0, index))];
    const link = row?.querySelector<HTMLElement>('[data-name] a') ?? row;
    link?.focus({ preventScroll: true });
    row?.scrollIntoView({ block: 'nearest' });
  }, []);
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      const on = event.target instanceof HTMLElement ? event.target : null;
      const row = on?.closest('tr');
      const here = row && body.current?.contains(row) ? row.sectionRowIndex : null;
      if (event.metaKey || event.ctrlKey || event.altKey || event.defaultPrevented) return;
      if (on?.closest('input:not([type=checkbox]), textarea, select, [contenteditable], dialog, [popover]')) return;
      if (event.key.length === 1 && !lettersOn(body.current)) return;
      const down = event.key === 'j' || event.key === 'ArrowDown';
      const up = event.key === 'k' || event.key === 'ArrowUp';
      if (down || up) {
        // The arrows scroll the page until someone is in the rows; j and k lead into them from anywhere.
        if (here === null && event.key.startsWith('Arrow')) return;
        event.preventDefault();
        focusRow(here === null ? (down ? 0 : (body.current?.rows.length ?? 1) - 1) : here + (down ? 1 : -1));
      } else if (event.key === 'x' && here !== null) {
        event.preventDefault();
        row?.querySelector<HTMLElement>('input[type=checkbox]')?.click();
      } else if (event.key === 'Escape' && here !== null) setMarked(new Set());
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [focusRow]);

  /* ── Does the table fit? ── */
  const menu = screen.rowActions.length > 0;
  const least =
    fields.reduce((sum, field, i) => sum + leastOf(field, i), 0) +
    (fields.length - 1 + (bulk.length ? 1 : 0) + (menu ? 1 : 0)) * GAP + GUTTER * 2 + (bulk.length ? PICK : 0) + (menu ? MENU : 0);
  // Until it is measured the table is cut at the edge rather than pushing the page sideways (overflow-x: clip below,
  // which unlike hidden leaves the sticky head alone).
  const [fits, setFits] = useState(true);
  const measure = useCallback((node: HTMLElement | null) => {
    if (!node) return undefined;
    const observer = new ResizeObserver(([entry]) => entry && setFits(entry.contentRect.width >= least || entry.contentRect.width < 576));
    observer.observe(node);
    return () => observer.disconnect();
  }, [least]);

  const reset = () => setQuery({ ...clear, q: null });
  const size = screen.query.size ?? page.size ?? 25;
  const current = screen.query.page ?? 1;
  const tab = page.tabs?.find((t) => t.id === screen.tab);
  const sort = screen.query.sort;

  return (
    <div ref={measure} className="@container border-t border-adm-line [&>*+*]:border-t">
      {page.tabs && page.tabs.length > 0 ? (
        <div role="group" aria-label={labels.listTabs} className="adm-scroll flex gap-1 px-3 py-2 [scrollbar-width:none] @xl:px-5">
          {page.tabs.map((t) => {
            const on = t.id === screen.tab;
            const count = screen.counts[t.id];
            return (
              <button key={t.id} type="button" aria-pressed={on} onClick={() => setQuery({ tab: t.id })} className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-adm px-2.5 font-medium whitespace-nowrap focus-visible:outline-offset-[-2px] pointer-coarse:h-10 ${on ? 'bg-adm-sunk text-adm-ink' : 'text-adm-muted hover:text-adm-ink'}`}>
                {t.label}
                {count === undefined ? null : <span className="font-normal text-adm-muted">{format.number(count)}</span>}
              </button>
            );
          })}
        </div>
      ) : null}

      {selected.length ? (
        <div className="sticky top-(--adm-top,0px) z-[11] flex min-h-12 items-center gap-3 bg-adm-brand-tint px-4 py-2 pointer-coarse:min-h-14 @xl:px-6">
          <p role="status" className="min-w-0 truncate font-medium text-adm-ink">
            <span className="hidden @xl:inline">{say(selected.length === 1 ? labels.listSelectedOne : labels.listSelectedMany, { n: format.number(selected.length), one: resource.one, many })}</span>
            <span className="@xl:hidden">{say(labels.listSelectedShort, { n: format.number(selected.length) })}</span>
          </p>
          <ActionRow module={moduleId} actions={bulk} rows={selected} many={many} label={labels.listMoreActions} />
          <IconButton icon="close" label={labels.listUnselect} onClick={() => setMarked(new Set())} className="ml-auto" />
        </div>
      ) : resource.searchable || filters.length ? (
        <div className="flex min-h-12 flex-wrap items-center gap-2 px-4 py-2 pointer-coarse:min-h-14 @xl:px-6">
          {resource.searchable ? <SearchBox label={say(labels.listSearch, { many })} onDown={() => focusRow(0)} /> : null}
          {filters.length ? <FilterMenus filters={filters} set={set} active={active} /> : null}
          <SortMenu fields={fields} sort={sort} />
          <FilterChips filters={filters} set={set} onClear={reset} />
        </div>
      ) : null}

      {rows.length === 0 ? (
        <div className="border-b border-adm-line">
          {screen.total > 0 ? (
            <Empty title={labels.listPastEnd} text={say(labels.listPastEndText, { many })}><Button onClick={() => setQuery({ page: null })}>{labels.listFirstPage}</Button></Empty>
          ) : words || active ? (
            <Empty title={say(labels.listNoMatch, { many })} text={labels.listNoMatchText}><Button onClick={reset}>{labels.listClear}</Button></Empty>
          ) : tab?.where ? (
            <Empty title={say(labels.listNoTab, { many, tab: tab.label })} text={labels.listNoTabText}><Button onClick={() => setQuery({ tab: page.tabs?.find((t) => !t.where)?.id ?? null })}>{say(labels.listShowAll, { many })}</Button></Empty>
          ) : (
            <Empty title={page.empty.title} text={page.empty.text}>
              {screen.actions.slice(0, 1).map((action) => <Button key={action.id} tone="primary" icon={action.icon} onClick={() => desk.start({ module: moduleId, action })}>{action.label}</Button>)}
            </Empty>
          )}
        </div>
      ) : (
        <div className={fits ? '[overflow-x:clip]' : 'adm-scroll max-h-[72dvh]'} {...(fits ? {} : { tabIndex: 0, role: 'region', 'aria-label': screen.title })}>
          <Table
            screen={screen} fields={fields} module={moduleId} menu={menu} pickable={bulk.length > 0} selected={selected} body={body}
            under={fits && selected.length > 0}
            least={fits ? undefined : least}
            onMarkAll={(on) => setMarked(on ? new Set(rows.map((row) => row.row.id)) : new Set())}
            onMark={mark}
            onShift={(event) => { shift.current = event.shiftKey; }}
            busy={pending}
          />
        </div>
      )}

      {rows.length > 0 ? (
        <nav aria-label={labels.listPages} className="flex h-12 items-center gap-1 px-4 pointer-coarse:h-14 @xl:px-6">
          <p role="status" className="mr-auto text-[12px] text-adm-muted">{say(labels.listPage, { from: format.number((current - 1) * size + 1), to: format.number((current - 1) * size + rows.length), total: format.number(screen.total) })}</p>
          {screen.total > size || current > 1 ? (
            <>
              <IconButton icon="arrow-left" label={labels.listPrevious} disabled={current <= 1} onClick={() => setQuery({ page: current > 2 ? String(current - 1) : null })} />
              <IconButton icon="arrow-right" label={labels.listNext} disabled={current * size >= screen.total} onClick={() => setQuery({ page: String(current + 1) })} />
            </>
          ) : null}
        </nav>
      ) : null}
    </div>
  );
}

/** Figures and dates are asked for from the top, words from A. */
const firstDir = (field: Field): 'asc' | 'desc' => (isFigure(field) || field.kind === 'date' || field.kind === 'datetime' || field.kind === 'progress' ? 'desc' : 'asc');

const sortTo = (field: Field, sort: ListScreen['query']['sort']): string => {
  const dir = sort?.key === field.key ? (sort.dir === 'asc' ? 'desc' : 'asc') : firstDir(field);
  return `${dir === 'desc' ? '-' : ''}${field.key}`;
};

/** A phone has no column heads, so the order is chosen here. */
function SortMenu({ fields, sort }: { fields: readonly Field[]; sort: ListScreen['query']['sort'] }) {
  const { labels, setQuery } = useAdmin();
  const sortable = fields.filter((field) => field.sortable);
  if (sortable.length === 0) return null;
  const entry = (field: Field) => {
    const on = sort?.key === field.key;
    return {
      id: field.key,
      label: on ? `${field.label}, ${sort.dir === 'asc' ? labels.listSortUp : labels.listSortDown}` : field.label,
      icon: on ? (sort.dir === 'asc' ? ('arrow-up' as const) : ('arrow-down' as const)) : ('sort' as const),
      onSelect: () => setQuery({ sort: sortTo(field, sort) }),
    };
  };
  return (
    <div className="@xl:hidden">
      <Menu label={labels.listSort} groups={[sortable.map(entry)]} face={<Icon name="sort" size={14} />} faceClass={`${buttonClass('neutral', true)} aria-expanded:bg-adm-sunk`} />
    </div>
  );
}

/**
 * A table drawn on a grid, so the same cells stand in columns on a wide page and in two lines on a phone. The display
 * values take the table's meaning away in some browsers; the roles give it back.
 */
function Table({ screen, fields, module, menu, pickable, selected, body, under, least, onMarkAll, onMark, onShift, busy }: {
  screen: ListScreen;
  fields: readonly Field[];
  module: string;
  menu: boolean;
  pickable: boolean;
  selected: readonly ScreenRow[];
  body: React.RefObject<HTMLTableSectionElement | null>;
  /** The selection bar stands above the head. */
  under: boolean;
  least: number | undefined;
  onMarkAll: (on: boolean) => void;
  onMark: (index: number, on: boolean) => void;
  onShift: (event: MouseEvent) => void;
  busy: boolean;
}) {
  const { labels, setQuery } = useAdmin();
  const { resource, rows } = screen;
  const sort = screen.query.sort;
  // The page's gutter belongs to the outer columns, so a row's line and its colour reach from edge to edge.
  const columns = [
    ...(pickable ? [`${PICK + GUTTER}px`] : []),
    ...fields.map((field, i) => {
      const edge = (i === 0 && !pickable ? GUTTER : 0) + (i === fields.length - 1 && !menu ? GUTTER : 0);
      return `minmax(${leastOf(field, i) + edge}px, ${mostOf(field, i, fields)})`;
    }),
    ...(menu ? [`${MENU + GUTTER}px`] : []),
  ].join(' ');

  // What a phone shows: the name and the state on the first line, the next two on the second, a figure at the right.
  const [, ...others] = fields;
  const state = others.find((field) => field.kind === 'status' && field.options?.some((option) => option.tone));
  const next = others.filter((field) => field !== state).slice(0, 2);
  const second = next.length === 2 && next[0] && isFigure(next[0]) ? [next[1], next[0]] : next;

  return (
    <table
      role="table"
      aria-busy={busy || undefined}
      className={`block w-full @xl:grid @xl:grid-cols-(--columns) @xl:gap-x-4 ${busy ? 'opacity-60 transition-opacity delay-100 duration-150' : ''}`}
      style={{ '--columns': columns, minWidth: least } as CSSProperties}
    >
      <caption className="adm-sr">{screen.title}</caption>
      <thead role="rowgroup" className="hidden @xl:contents">
        <tr role="row" className="sticky z-10 col-span-full grid h-9 grid-cols-subgrid items-center border-b border-adm-line bg-adm-surface px-6" style={{ top: under ? 'calc(var(--adm-top, 0px) + 48px)' : least ? 0 : 'var(--adm-top, 0px)' }}>
          {pickable ? (
            <th role="columnheader" scope="col" className="flex p-0">
              <Check checked={selected.length === rows.length} mixed={selected.length > 0 && selected.length < rows.length} label={say(labels.listSelectAll, { many: resource.many })} onChange={onMarkAll} />
            </th>
          ) : null}
          {fields.map((field) => {
            const on = sort?.key === field.key;
            const right = isFigure(field);
            return (
              <th key={field.key} role="columnheader" scope="col" aria-sort={on ? (sort.dir === 'asc' ? 'ascending' : 'descending') : undefined} className={`flex min-w-0 p-0 ${right ? 'justify-end' : ''}`}>
                {field.sortable ? (
                  <button type="button" onClick={() => setQuery({ sort: sortTo(field, sort) })} className={`adm-label group/sort -mx-1 inline-flex h-7 min-w-0 items-center gap-1 rounded-adm px-1 hover:text-adm-ink ${right ? 'flex-row-reverse' : ''} ${on ? '!text-adm-ink' : ''}`}>
                    <span className="truncate">{field.label}</span>
                    <Icon name={on ? (sort.dir === 'asc' ? 'arrow-up' : 'arrow-down') : 'sort'} size={12} className={on ? '' : 'opacity-0 group-hover/sort:opacity-100 group-focus-visible/sort:opacity-100'} />
                  </button>
                ) : <span className="adm-label truncate">{field.label}</span>}
              </th>
            );
          })}
          {menu ? <th role="columnheader" scope="col" className="p-0"><span className="adm-sr">{labels.listActions}</span></th> : null}
        </tr>
      </thead>
      <tbody ref={body} role="rowgroup" className="block @xl:contents">
        {rows.map((row, i) => (
          <Line
            key={row.row.id}
            row={row} index={i} fields={fields} state={state} second={second} titleField={resource.fields.find((field) => field.key === resource.titleKey)}
            module={module} actions={screen.rowActions} menu={menu} pickable={pickable} selected={selected.includes(row)} onMark={onMark} onShift={onShift}
          />
        ))}
      </tbody>
    </table>
  );
}

function Line({ row, index, fields, state, second, titleField, module, actions, menu, pickable, selected, onMark, onShift }: {
  row: ScreenRow;
  index: number;
  fields: readonly Field[];
  state: Field | undefined;
  second: readonly (Field | undefined)[];
  titleField: Field | undefined;
  module: string;
  actions: readonly ActionSpec[];
  menu: boolean;
  pickable: boolean;
  selected: boolean;
  onMark: (index: number, on: boolean) => void;
  onShift: (event: MouseEvent) => void;
}) {
  const { labels, format, Link } = useAdmin();
  const name = (titleField && cellText(titleField, row.row, format, labels)) || row.row.id;
  // A phone's places: row and column of each shown cell; everything else is left to the record's own page.
  const narrow = (field: Field, i: number): string => {
    if (i === 0) return 'col-start-2 row-start-1';
    if (field === state) return 'col-start-3 row-start-1 justify-end';
    if (field === second[0]) return 'col-start-2 row-start-2 text-[12px] text-adm-muted';
    if (field === second[1]) return 'col-start-3 row-start-2 justify-end text-[12px] text-adm-muted';
    return 'hidden';
  };
  return (
    <tr
      role="row"
      tabIndex={row.href ? undefined : -1}
      className={`relative grid scroll-mt-24 scroll-mb-4 grid-cols-[auto_minmax(0,1fr)_auto_auto] items-center gap-x-3 border-b border-adm-line px-4 py-2.5 last:border-b-0 @xl:col-span-full @xl:h-[var(--adm-row,40px)] @xl:grid-cols-subgrid @xl:gap-x-4 @xl:px-6 @xl:py-0 ${selected ? 'bg-adm-brand-tint before:absolute before:inset-y-0 before:left-0 before:w-0.5 before:bg-adm-brand' : row.href ? 'hover:bg-adm-alt' : ''}`}
    >
      {pickable ? (
        <td role="cell" className="relative z-[1] row-span-2 flex self-center p-0 @xl:row-span-1">
          {/* The label makes the target larger than the box, so a finger does not open the record by mistake. */}
          <label className="-m-3 flex p-3"><Check checked={selected} label={say(labels.listSelectRow, { title: name })} onClick={onShift} onChange={(on) => onMark(index, on)} /></label>
        </td>
      ) : null}
      {fields.map((field, i) => (
        <td key={field.key} role="cell" data-name={i === 0 ? '' : undefined} className={`flex min-w-0 items-center p-0 @xl:col-auto @xl:row-auto @xl:flex @xl:text-[13px] @xl:text-adm-body ${isFigure(field) ? '@xl:justify-end' : '@xl:justify-start'} ${narrow(field, i)}`}>
          <span className="grid min-w-0 max-w-full grid-cols-[minmax(0,auto)]">
            {i === 0 && row.href ? (
              // The link reaches over the whole line, so a click anywhere opens it and the browser's own ways (a new tab,
              // the middle button, copy address) work. What lies above it has z-[1].
              <Link href={row.href} className="block truncate font-medium text-adm-ink after:absolute after:inset-0 after:content-[''] focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-(--adm-focus) focus-visible:after:outline-solid">
                <Cell field={field} row={row} dense plain />
              </Link>
            ) : i === 0 ? <span className="block truncate font-medium text-adm-ink"><Cell field={field} row={row} dense /></span> : <Cell field={field} row={row} dense />}
          </span>
        </td>
      ))}
      {menu ? (
        <td role="cell" className="relative z-[1] col-start-4 row-span-2 row-start-1 flex justify-end self-center p-0 @xl:col-auto @xl:row-auto">
          {actions.some((action) => allowedRows(action, [row]).length) ? <ActionMenu module={module} actions={actions} rows={[row]} label={say(labels.listRowActions, { title: name })} /> : null}
        </td>
      ) : null}
    </tr>
  );
}
