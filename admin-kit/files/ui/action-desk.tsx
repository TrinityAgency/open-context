'use client';

import { createContext, useContext } from 'react';

import type { ActionResult, Value } from '../admin-types';
import type { ActionSpec, ScreenRow } from '../frame';

export type ActionCall = {
  module: string;
  action: ActionSpec;
  rows?: readonly ScreenRow[];
  /** Values already known, e.g. the column a card was dropped on: runs at once when nothing else is asked. */
  input?: Readonly<Record<string, Value>>;
  /** What the rows looked like when the person decided (the column a card was dragged from): handed to the door as it is. */
  expect?: Readonly<Record<string, Value>>;
  /**
   * Told what came of it in the end, for a page that showed the change before it was made. A refusal the desk still
   * talks over with the person in its form is not the end; when they give up, `onCancel` is called instead.
   */
  onResult?(result: ActionResult): void;
  onCancel?(): void;
};

/**
 * Where every action starts, from a button, a row's menu, a selection, a moved card or the palette. The desk asks what
 * the action asks (confirm, form), runs it through the host, then shows the message. Nothing else calls `run`.
 */
export type ActionDesk = {
  start(call: ActionCall): void;
  /** The action running now, for a busy state on what started it. */
  running: { module: string; action: string; ids: readonly string[] } | null;
};

export const ActionDeskContext = createContext<ActionDesk | null>(null);

export function useActionDesk(): ActionDesk {
  const desk = useContext(ActionDeskContext);
  if (!desk) throw new Error('useActionDesk() outside the admin shell');
  return desk;
}
