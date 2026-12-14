'use client';

import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';

import type { Field, Option, Tone, Value } from '../admin-types';
import type { ActionSpec, ScreenOf, ScreenRow } from '../frame';
import { useActionDesk } from '../ui/action-desk';
import { Cell, cellText, isFigure } from '../ui/cell';
import { useAdmin } from '../ui/context';
import { Icon } from '../ui/icon';
import { Menu, type MenuItem } from '../ui/menu';
import { buttonClass, Empty, Key, toneText } from '../ui/primitives';
import { FilterChips, FilterMenus, useFilters } from './filters';
import { Notice } from './notice';
import { say } from './say';
import { SearchBox } from './search-box';
import { useDrag } from './use-drag';

type BoardScreen = ScreenOf<'board'>;
type Column = { value: string; label: string; tone: Tone; /** A card can be put here: not under what is retired, and not under no value. */ open: boolean; rows: ScreenRow[] };

/** A card shown in its new column before the answer is in (`until` is null), then until rows newer than these arrive. */
type Ahead = { to: string; until: readonly ScreenRow[] | null };

/** Rows whose value is none of the options stand under this, and only if there are any. */
const NONE = '';

export function BoardView({ screen }: { screen: BoardScreen }) {
  const { address, labels, format, pending, setQuery } = useAdmin();
  const desk = useActionDesk();
  const { page, resource, rows, move } = screen;
  const moduleId = screen.module?.id ?? '';
  const field = (key: string | undefined) => resource.fields.find((f) => f.key === key);
  const group = field(page.groupBy);
  const sum = field(page.sum);
  const { filters, active, set, clear } = useFilters(resource.fields.filter((f) => f.key !== page.groupBy));

  const [ahead, setAhead] = useState<Readonly<Record<string, Ahead>>>({});
  /** The last thing that happened to a card, read out: a sentence, or the card that went back, wherever it is by then. */
  const [told, setTold] = useState<string | { back: string }>('');
  const latest = useRef({ rows, words: address.query.q });
  useEffect(() => {
    latest.current = { rows, words: address.query.q };
  });

  /** What the card is seen to be: its own value, or the one it was just given. */
  const valueOf = (row: ScreenRow): Value => {
    const early = ahead[row.row.id];
    return early && (early.until === null || early.until === rows) ? early.to : (row.row[page.groupBy] ?? null);
  };
  const columnOf = (row: ScreenRow): string => {
    const value = valueOf(row);
    return group?.options?.find((option) => option.value === value)?.value ?? NONE;
  };
  const labelOf = (row: ScreenRow): string => columns.find((column) => column.value === columnOf(row))?.label ?? '';
  const named: readonly Option[] = group?.options ?? [];
  const all: Column[] = [...named.map((option) => ({ ...option, tone: option.tone ?? 'neutral' })), { value: NONE, label: say(labels.boardNoValue, { field: group?.label ?? page.groupBy }), tone: 'neutral' as Tone, retired: true }]
    .map((option) => ({ value: option.value, label: option.label, tone: option.tone, open: !option.retired, rows: rows.filter((row) => columnOf(row) === option.value) }));
  const columns = all.filter((column) => column.open || column.rows.length > 0);
  const takes = (value: string | null): boolean => columns.some((column) => column.open && column.value === value);
  const titleOf = (row: ScreenRow): string => {
    const f = field(page.card.title);
    return f ? cellText(f, row.row, format, labels) : row.row.id;
  };
  const mayMove = (row: ScreenRow): boolean => move !== null && row.allowed.includes(move.id);

  /* ── Moving ── */
  const refocus = useRef<string | null>(null);
  const carry = (id: string, to: string, taken?: { from: Value }) => {
    const row = rows.find((r) => r.row.id === id);
    // One move at a time: the next would say it comes from a column that the server does not know of yet.
    if (!row || !move || !takes(to) || !mayMove(row) || columnOf(row) === to || ahead[id]?.until === null) return;
    const from = taken ? taken.from : valueOf(row);
    const title = titleOf(row);
    /** Refused, or left while the desk asked for more. Only the server knows where the card is now, so the page is loaded again. */
    const back = () => {
      refocus.current = document.activeElement === document.body || document.activeElement?.closest('[data-card]') ? id : null;
      setAhead((old) => Object.fromEntries(Object.entries(old).filter(([key]) => key !== id)));
      setTold({ back: id });
      // Through the words searched for, because a host replaces the address for those instead of adding a step to "back".
      setQuery({ q: latest.current.words ?? null });
    };
    setAhead((old) => ({ ...old, [id]: { to, until: null } }));
    desk.start({
      module: moduleId,
      action: move,
      rows: [row],
      input: { [page.groupBy]: to },
      // Someone else may have moved it meanwhile; then this move was decided on an old picture, and the door refuses.
      expect: { [page.groupBy]: from },
      onResult: (result) => {
        if (!result.ok) return back();
        // From here on the rows decide, as soon as newer ones than these arrive.
        setAhead((old) => ({ ...old, [id]: { to, until: latest.current.rows } }));
        setTold(say(labels.boardMoved, { title, column: columns.find((column) => column.value === to)?.label ?? to }));
        return undefined;
      },
      onCancel: back,
    });
  };
  /** What the card in the hand was when it was taken: the page may change before it is dropped. */
  const lifted = useRef<{ from: Value } | undefined>(undefined);
  const lift = (event: PointerEvent<HTMLElement>, row: ScreenRow) => {
    lifted.current = { from: valueOf(row) };
    down(event, row.row.id);
  };
  const { drag, down, boardRef, ghostRef, onClickCapture, onContextMenu } = useDrag((id, to) => carry(id, to, lifted.current));
  const carried = drag ? rows.find((row) => row.row.id === drag.id) : undefined;
  const goal = drag && carried && drag.over !== null && takes(drag.over) && drag.over !== columnOf(carried) ? drag.over : null;

  /* ── Keys ── */
  const board = useRef<HTMLDivElement | null>(null);
  const focusCard = useCallback((id: string) => {
    const card = board.current?.querySelector<HTMLElement>(`[data-card="${CSS.escape(id)}"]`);
    (card?.querySelector<HTMLElement>('a') ?? card)?.focus({ preventScroll: true });
    card?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, []);
  // A card that changes its column is drawn anew, and takes the focus along.
  useEffect(() => {
    if (!refocus.current) return;
    focusCard(refocus.current);
    refocus.current = null;
  });
  const key = (event: KeyboardEvent<HTMLElement>, row: ScreenRow) => {
    if (event.metaKey || event.ctrlKey || event.altKey || !event.key.startsWith('Arrow')) return;
    const c = columns.findIndex((column) => column.rows.includes(row));
    const r = columns[c]?.rows.indexOf(row) ?? 0;
    const side = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0;
    event.preventDefault();
    if (event.shiftKey) {
      // The next one that takes a card, past those that do not.
      const to = (side < 0 ? columns.slice(0, c).reverse() : columns.slice(c + 1)).find((column) => column.open);
      if (!side || !to || !mayMove(row)) return;
      refocus.current = row.row.id;
      carry(row.row.id, to.value);
      return;
    }
    if (!side) {
      const next = columns[c]?.rows[r + (event.key === 'ArrowDown' ? 1 : -1)];
      if (next) focusCard(next.row.id);
      return;
    }
    for (let i = c + side; i >= 0 && i < columns.length; i += side) {
      const there = columns[i]?.rows ?? [];
      const next = there[Math.min(r, there.length - 1)];
      if (next) return focusCard(next.row.id);
    }
  };

  /** The board ends at the lower edge of the window, so its scrollbar and every column's head stay in sight. */
  const setBoard = useCallback((node: HTMLDivElement | null) => {
    board.current = node;
    const off = boardRef(node);
    if (!node) return undefined;
    const fit = () => node.style.setProperty('--top', `${Math.round(Math.max(0, node.getBoundingClientRect().top + window.scrollY))}px`);
    fit();
    // The filters above may take a second line.
    const above = new ResizeObserver(fit);
    if (node.previousElementSibling) above.observe(node.previousElementSibling);
    window.addEventListener('resize', fit);
    return () => {
      off?.();
      above.disconnect();
      window.removeEventListener('resize', fit);
      board.current = null;
    };
  }, [boardRef]);

  const asked = Boolean(address.query.q) || active > 0;
  if (rows.length === 0 && !asked) {
    return <div className="border-y border-adm-line"><Empty title={say(labels.boardNone, { many: resource.many })} text={labels.boardNoneText} /></div>;
  }
  const others = screen.rowActions.filter((action) => action.id !== move?.id);
  const first = columns.flatMap((column) => column.rows)[0];
  // Not every card is here: then a column's number is a least one, and its sum would be a wrong one.
  const capped = screen.total > rows.length;
  const returned = typeof told === 'string' ? undefined : rows.find((row) => row.row.id === told.back);
  const news = typeof told === 'string' ? told : returned ? say(labels.boardBack, { title: titleOf(returned), column: labelOf(returned) }) : '';

  return (
    <div className="@container border-t border-adm-line">
      <div className="border-b border-adm-line">
        <div className="flex min-h-12 flex-wrap items-center gap-2 px-4 py-2 pointer-coarse:min-h-14 @xl:px-6">
          {resource.searchable ? <SearchBox label={say(labels.listSearch, { many: resource.many })} onDown={() => first && focusCard(first.row.id)} /> : null}
          {filters.length ? <FilterMenus filters={filters} set={set} active={active} /> : null}
          <FilterChips filters={filters} set={set} onClear={() => setQuery({ ...clear, q: null })} />
          {rows.some(mayMove) ? (
            <p className="ml-auto hidden items-center gap-1 text-[12px] text-adm-muted @3xl:flex pointer-coarse:!hidden">
              <Key>⇧</Key><Key>←</Key><Key>→</Key><span className="ml-1">{labels.boardKeys}</span>
            </p>
          ) : null}
        </div>
        {capped ? <Notice>{say(labels.boardCapped, { n: format.number(rows.length), total: format.number(screen.total), many: resource.many })}{resource.searchable || filters.length ? ` ${labels.boardNarrow}` : ''}</Notice> : null}
      </div>
      <div
        ref={setBoard}
        data-board=""
        onClickCapture={onClickCapture}
        onContextMenu={onContextMenu}
        onDragStart={(event) => event.preventDefault()}
        aria-busy={pending || undefined}
        className={`adm-scroll flex h-[max(24rem,calc(100dvh-var(--top,15rem)-var(--adm-bottom,0px)))] snap-x snap-mandatory border-b border-adm-line @xl:snap-none ${drag ? 'cursor-grabbing !snap-none' : ''}`}
      >
        {columns.map((column) => {
          const count = column.rows.length;
          const total = sum ? column.rows.reduce((n, row) => n + Number(row.row[sum.key] ?? 0), 0) : 0;
          // Where the card will stand: the source's order decides, not the height it was dropped at.
          const landing = goal === column.value && carried ? column.rows.findIndex((row) => rows.indexOf(row) > rows.indexOf(carried)) : -2;
          const line = landing === -2 ? -1 : landing === -1 ? count : landing;
          const unknown = capped && count === 0;
          return (
            <section
              key={column.value}
              data-column={column.value}
              aria-label={unknown ? column.label : say(capped ? labels.boardColumnCapped : labels.boardColumn, { column: column.label, n: format.number(count), many: resource.many })}
              className={`flex w-[86%] shrink-0 snap-center flex-col border-r border-adm-line last:border-r-0 @xl:w-auto @xl:min-w-60 @xl:flex-1 @xl:shrink-0 @xl:basis-60 ${goal === column.value ? 'bg-adm-sunk' : 'bg-adm-alt'}`}
            >
              <header className="flex h-10 shrink-0 items-center gap-2 border-b border-adm-line bg-adm-surface px-3">
                <span aria-hidden="true" className={`size-1.5 shrink-0 rounded-full ${column.tone === 'neutral' ? 'bg-adm-line-strong' : `bg-current ${toneText[column.tone]}`}`} />
                <h2 className="truncate font-medium text-adm-ink">{column.label}</h2>
                {unknown ? null : <span className="text-adm-muted">{format.number(count)}{capped ? '+' : ''}</span>}
                {sum && !capped ? <span className="ml-auto text-[12px] whitespace-nowrap text-adm-muted">{cellText(sum, { id: '', [sum.key]: total }, format, labels)}</span> : null}
              </header>
              <ul data-cards="" className="adm-scroll flex min-h-0 flex-1 flex-col gap-2 p-2">
                {column.rows.map((row, i) => (
                  <li
                    key={row.row.id}
                    data-card={row.row.id}
                    tabIndex={row.href ? undefined : 0}
                    onPointerDown={mayMove(row) ? (event) => lift(event, row) : undefined}
                    onKeyDown={(event) => key(event, row)}
                    className={`relative shrink-0 rounded-adm border border-adm-line bg-adm-raised hover:border-adm-line-strong ${mayMove(row) ? 'cursor-grab select-none [-webkit-touch-callout:none]' : ''} ${drag?.id === row.row.id ? 'opacity-40' : ''}`}
                  >
                    {line === i ? <DropLine /> : null}
                    <CardFace row={row} page={page} fields={resource.fields} />
                    <CardMenu row={row} title={titleOf(row)} module={moduleId} columns={mayMove(row) ? columns.filter((c) => c.open && c.value !== column.value) : []} actions={others} onMove={(to) => { refocus.current = row.row.id; carry(row.row.id, to); }} />
                  </li>
                ))}
                {count === 0 ? <li className="relative px-1 py-1 text-[12px] text-adm-muted">{line >= 0 ? <DropLine /> : null}{capped ? say(labels.boardEmptyCapped, { many: resource.many }) : labels.boardEmpty}</li> : line === count ? <li aria-hidden="true" className="relative h-0"><DropLine /></li> : null}
              </ul>
            </section>
          );
        })}
      </div>
      {drag && carried ? (
        <div ref={ghostRef} popover="manual" aria-hidden="true" className="pointer-events-none fixed inset-auto top-0 left-0 m-0 cursor-grabbing overflow-visible rounded-adm bg-adm-raised text-adm-body shadow-adm" style={{ width: drag.width }}>
          <CardFace row={carried} page={page} fields={resource.fields} plain />
        </div>
      ) : null}
      <p role="status" className="adm-sr">{drag && carried ? say(labels.boardLifted, { title: titleOf(carried) }) : news}</p>
    </div>
  );
}

const DropLine = () => <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 -top-[6px] h-0.5 bg-adm-ink" />;

function CardFace({ row, page, fields, plain = false }: { row: ScreenRow; page: BoardScreen['page']; fields: readonly Field[]; plain?: boolean }) {
  const { Link } = useAdmin();
  const field = (key: string | undefined) => fields.find((f) => f.key === key);
  const title = field(page.card.title);
  const meta = (page.card.meta ?? []).flatMap((key) => field(key) ?? []);
  const person = field(page.card.person);
  const name = title ? <Cell field={title} row={row} plain /> : row.row.id;
  return (
    <div className="flex flex-col gap-1.5 px-3 py-2.5">
      <p className="line-clamp-2 pr-6 leading-[18px] font-medium text-adm-ink">
        {row.href && !plain
          ? <Link href={row.href} className="after:absolute after:inset-0 after:rounded-adm after:content-[''] focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-(--adm-focus) focus-visible:after:outline-solid">{name}</Link>
          : name}
      </p>
      {meta.length ? (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] leading-4 text-adm-muted">
          {meta.map((f) => <span key={f.key} title={f.label} className={`min-w-0 max-w-full ${isFigure(f) ? 'font-medium text-adm-body' : ''}`}><Cell field={f} row={row} dense plain /></span>)}
        </div>
      ) : null}
      {person ? <div className="text-[12px] leading-4 text-adm-muted"><Cell field={person} row={row} dense plain /></div> : null}
    </div>
  );
}

/** One "…" for both: where the card can go (the same as carrying it there), and the record's other actions. */
function CardMenu({ row, title, module, columns, actions, onMove }: { row: ScreenRow; title: string; module: string; columns: readonly Column[]; actions: readonly ActionSpec[]; onMove: (to: string) => void }) {
  const { labels } = useAdmin();
  const desk = useActionDesk();
  const item = (action: ActionSpec): MenuItem => ({ id: action.id, label: action.label, icon: action.icon, danger: action.tone === 'danger', onSelect: () => desk.start({ module, action, rows: [row] }) });
  const offered = actions.filter((action) => row.allowed.includes(action.id));
  const moves = columns.map((column): MenuItem => ({ id: `to.${column.value}`, label: column.label, icon: 'arrow-right', onSelect: () => onMove(column.value) }));
  if (moves.length + offered.length === 0) return null;
  return (
    <div className="absolute top-1 right-1 z-[1]">
      <Menu
        label={say(moves.length ? labels.boardMenu : labels.listRowActions, { title })}
        head={moves.length ? <p className="adm-label px-3 pt-2 pb-1">{labels.boardMoveTo}</p> : undefined}
        groups={[moves, offered.filter((a) => a.tone !== 'danger').map(item), offered.filter((a) => a.tone === 'danger').map(item)]}
        face={<Icon name="more" />}
        faceClass={`${buttonClass('quiet', true)} !size-7 aria-expanded:bg-adm-sunk aria-expanded:text-adm-ink pointer-coarse:!size-10`}
      />
    </div>
  );
}
