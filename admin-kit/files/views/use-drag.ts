'use client';

import { useCallback, useEffect, useRef, useState, type MouseEvent, type PointerEvent } from 'react';

export type Drag = { id: string; over: string | null; width: number };

/** How long a finger rests before it lifts a card instead of scrolling, and how far a mouse moves before it does. */
const HOLD = 220;
const START = 5;
const EDGE = 56;

type Press = { id: string; x: number; y: number; dx: number; dy: number; width: number; touch: boolean; timer?: ReturnType<typeof setTimeout> };

/**
 * Carries a card over the columns of a board, by mouse, pen or finger. Columns are found by `data-column`, the part of
 * one that scrolls by `data-cards`. `onDrop` is told the card and the column; nothing is told when it goes back.
 */
export function useDrag(onDrop: (id: string, column: string) => void) {
  const [drag, setDrag] = useState<Drag | null>(null);
  const ghost = useRef<HTMLDivElement | null>(null);
  const press = useRef<Press | null>(null);
  const live = useRef<{ over: string | null } | null>(null);
  const pointer = useRef({ x: 0, y: 0 });
  const swallow = useRef(false);
  const stop = useRef<(() => void) | null>(null);
  const drop = useRef(onDrop);
  useEffect(() => {
    drop.current = onDrop;
  });

  const follow = useCallback(() => {
    const from = press.current;
    if (ghost.current && from) ghost.current.style.translate = `${pointer.current.x - from.dx}px ${pointer.current.y - from.dy}px`;
  }, []);

  const down = (event: PointerEvent<HTMLElement>, id: string) => {
    const on = event.target as HTMLElement;
    if (event.button !== 0 || press.current || on.closest('button, [popover]')) return;
    const board = event.currentTarget.closest<HTMLElement>('[data-board]');
    if (!board) return;
    const box = event.currentTarget.getBoundingClientRect();
    const own: Press = { id, x: event.clientX, y: event.clientY, dx: event.clientX - box.left, dy: event.clientY - box.top, width: box.width, touch: event.pointerType === 'touch' };
    press.current = own;
    pointer.current = { x: event.clientX, y: event.clientY };
    let frame = 0;

    const look = () => {
      const { x, y } = pointer.current;
      const area = board.getBoundingClientRect();
      const inside = x >= area.left && x <= area.right && y >= area.top - EDGE && y <= area.bottom + EDGE;
      const column = inside ? [...board.querySelectorAll<HTMLElement>('[data-column]')].find((c) => { const b = c.getBoundingClientRect(); return x >= b.left && x < b.right; }) : undefined;
      const over = column?.dataset.column ?? null;
      if (live.current && live.current.over !== over) {
        live.current.over = over;
        setDrag((old) => old && { ...old, over });
      }
      return { area, cards: column?.querySelector<HTMLElement>('[data-cards]') };
    };
    /** Near an edge the board, or the column under the card, scrolls on; the nearer, the faster. */
    const roll = () => {
      const { area, cards } = look();
      const { x, y } = pointer.current;
      const pull = (at: number, low: number, high: number) => (at < low + EDGE ? -(low + EDGE - at) : at > high - EDGE ? at - (high - EDGE) : 0) / 5;
      board.scrollLeft += pull(x, area.left, area.right);
      if (cards) {
        const own = cards.getBoundingClientRect();
        cards.scrollTop += pull(y, own.top, own.bottom);
      }
      frame = requestAnimationFrame(roll);
    };
    const lift = () => {
      live.current = { over: null };
      setDrag({ id, over: null, width: own.width });
      if (own.touch) navigator.vibrate?.(8);
      frame = requestAnimationFrame(roll);
    };
    const end = () => {
      clearTimeout(own.timer);
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', end);
      window.removeEventListener('keydown', key, true);
      press.current = null;
      live.current = null;
      stop.current = null;
      setDrag(null);
    };
    const move = (e: globalThis.PointerEvent) => {
      pointer.current = { x: e.clientX, y: e.clientY };
      const far = Math.hypot(e.clientX - own.x, e.clientY - own.y);
      if (live.current) follow();
      else if (own.touch && far > 8) end();
      else if (!own.touch && far > START) lift();
    };
    const up = () => {
      const over = live.current?.over;
      // The press that carried a card must not also open it.
      if (live.current) {
        swallow.current = true;
        setTimeout(() => { swallow.current = false; }, 0);
      }
      end();
      if (over) drop.current(id, over);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || !live.current) return;
      e.preventDefault();
      e.stopPropagation();
      end();
    };
    if (own.touch) own.timer = setTimeout(lift, HOLD);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', end);
    window.addEventListener('keydown', key, true);
    stop.current = end;
  };

  useEffect(() => () => stop.current?.(), []);

  /** On the board: while a card is carried a finger does not scroll, so its moves must be stoppable from the start. */
  const boardRef = useCallback((node: HTMLElement | null) => {
    if (!node) return undefined;
    const still = (event: TouchEvent) => live.current && event.cancelable && event.preventDefault();
    node.addEventListener('touchmove', still, { passive: false });
    return () => node.removeEventListener('touchmove', still);
  }, []);

  /** On the copy that follows the pointer. The top layer keeps it above everything, uncut by any scrolling box. */
  const ghostRef = useCallback((node: HTMLDivElement | null) => {
    ghost.current = node;
    node?.showPopover?.();
    follow();
  }, [follow]);

  return {
    drag,
    down,
    boardRef,
    ghostRef,
    onClickCapture: (event: MouseEvent) => {
      if (!swallow.current) return;
      event.preventDefault();
      event.stopPropagation();
    },
    onContextMenu: (event: MouseEvent) => {
      if (press.current?.touch) event.preventDefault();
    },
  };
}
