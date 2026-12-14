'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import type { AdminActs } from '../frame';
import { useAdmin } from '../ui/context';
import { Layer } from '../ui/layer';
import { Button } from '../ui/primitives';

/** Keeps something from being lost unasked; calling what it returns lets it go. */
type Hold = (what: object) => () => void;

export const HoldContext = createContext<Hold>(() => () => {});

/** While `what` is there (the typed values of a form), leaving the page asks first. New values ask anew. */
export function useHold(what: object | null): void {
  const hold = useContext(HoldContext);
  useEffect(() => (what ? hold(what) : undefined), [hold, what]);
}

const pathOf = (href: string): string | undefined => href.split(/[?#]/, 1)[0];
/** The browser asks in its own words. Older ones want the second line. */
const onClose = (event: BeforeUnloadEvent) => {
  event.preventDefault();
  event.returnValue = true;
};

export type Leaving = { acts: AdminActs; hold: Hold; /** The question is open. */ asking: boolean; stay(): void; leave(): void };

/**
 * The host's acts with one difference: `go` to another page and `signOut` ask first while something is held. Every link
 * and the palette go through it. It only ever asks; whoever says "leave" is let through, and is not asked again however long
 * the next page takes or if it never comes, until something new is typed.
 */
export function useLeaving(host: AdminActs): Leaving {
  const held = useRef(new Set<object>());
  /** What was about to happen when it asked. */
  const [wanted, setWanted] = useState<(() => void) | null>(null);

  const hold = useCallback<Hold>((what) => {
    held.current.add(what);
    // Only while there is something to lose: a page with this listener cannot be kept for the back button.
    window.addEventListener('beforeunload', onClose);
    return () => {
      held.current.delete(what);
      if (held.current.size > 0) return;
      window.removeEventListener('beforeunload', onClose);
      // Saved, or gone with its page: the question has lost its point.
      setWanted(null);
    };
  }, []);

  const acts = useMemo<AdminActs>(() => {
    const ask = (then: () => void) => {
      if (held.current.size > 0) setWanted(() => then);
      else then();
    };
    const { signOut } = host;
    return {
      ...host,
      go: (href) => (pathOf(href) === host.address.path ? host.go(href) : ask(() => host.go(href))),
      signOut: signOut && (() => ask(signOut)),
    };
  }, [host]);

  return {
    acts,
    hold,
    asking: wanted !== null,
    stay: () => setWanted(null),
    leave: () => {
      held.current.clear();
      window.removeEventListener('beforeunload', onClose);
      setWanted(null);
      wanted?.();
    },
  };
}

export function LeaveQuestion({ onStay, onLeave }: { onStay(): void; onLeave(): void }) {
  const { labels } = useAdmin();
  return (
    <Layer place="middle" role="alertdialog" label={labels.deskLeaveAsk} onLeave={onStay}>
      <div className="flex flex-col gap-4 p-5">
        <h2 className="font-adm-heading text-[16px] leading-6 font-semibold text-balance text-adm-ink">{labels.deskLeaveAsk}</h2>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button data-autofocus="" onClick={onStay}>{labels.deskLeaveKeep}</Button>
          <Button tone="danger" onClick={onLeave}>{labels.deskLeaveDrop}</Button>
        </div>
      </div>
    </Layer>
  );
}
