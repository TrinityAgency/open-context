'use client';

import { useLayoutEffect, useRef, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react';

/** The page's own place for focus when what opened a layer is gone. The shell puts this id on its `<main>`. */
export const MAIN_ID = 'adm-main';

let open = 0;
let unlocked = { overflow: '', paddingRight: '' };

/** True while a modal layer is up. The palette's shortcut asks, so it never opens over a half-typed form. */
export const layerIsOpen = (): boolean => open > 0;

// The page behind must not scroll, and must not jump sideways when its scrollbar goes.
function lockPage(): () => void {
  const { style, clientWidth } = document.documentElement;
  if (open === 0) {
    unlocked = { overflow: style.overflow, paddingRight: style.paddingRight };
    const bar = window.innerWidth - clientWidth;
    style.overflow = 'hidden';
    if (bar > 0) style.paddingRight = `${bar}px`;
  }
  open += 1;
  return () => {
    open -= 1;
    if (open === 0) Object.assign(style, unlocked);
  };
}

const PLACE = {
  middle: 'm-auto w-[min(440px,calc(100%-32px))] max-h-[calc(100dvh-32px)] rounded-adm',
  top: 'mx-auto mt-2 w-[min(640px,calc(100%-16px))] max-h-[calc(100dvh-16px)] rounded-adm sm:mt-[12dvh] sm:max-h-[76dvh]',
  right: 'ml-auto h-dvh w-full [--adm-from:translateX(16px)] sm:w-[460px]',
  left: 'mr-auto h-dvh w-[min(288px,calc(100%-48px))] [--adm-from:translateX(-16px)]',
} as const;

export type LayerProps = {
  place: keyof typeof PLACE;
  /** Someone wants out: Escape, a press beside it, the phone's back gesture. The owner decides whether it goes. */
  onLeave(): void;
  role?: 'dialog' | 'alertdialog';
  label?: string;
  labelledBy?: string;
  describedBy?: string;
  children: ReactNode;
};

/**
 * A modal layer on the browser's own `<dialog>`: it keeps the focus inside, the page behind still, and gives the focus
 * back to what had it. Draw it while it should be open; take it away to close it. Focus starts on the element marked
 * `data-autofocus`, else on the first control.
 */
export function Layer({ place, onLeave, role = 'dialog', label, labelledBy, describedBy, children }: LayerProps) {
  const box = useRef<HTMLDialogElement>(null);
  const pressedBeside = useRef(false);

  useLayoutEffect(() => {
    const dialog = box.current;
    if (!dialog) return undefined;
    const before = document.activeElement;
    if (!dialog.open) dialog.showModal();
    dialog.querySelector<HTMLElement>('[data-autofocus]')?.focus();
    const unlock = lockPage();
    return () => {
      unlock();
      // close() gives the focus back by itself, as long as what had it is still there.
      dialog.close();
      if (!before?.isConnected) document.getElementById(MAIN_ID)?.focus({ preventScroll: true });
    };
  }, []);

  const isBeside = (event: MouseEvent<HTMLDialogElement>): boolean => event.target === event.currentTarget;

  return (
    <dialog
      ref={box}
      role={role}
      aria-modal="true"
      aria-label={label}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      onKeyDown={(event: KeyboardEvent) => {
        // A React event climbs out of the layer to the row or menu that drew it; its keys are not meant for them.
        event.stopPropagation();
        if (event.key !== 'Escape' || event.defaultPrevented) return;
        event.preventDefault();
        onLeave();
      }}
      onCancel={(event) => {
        event.preventDefault();
        onLeave();
      }}
      onMouseDown={(event) => {
        pressedBeside.current = isBeside(event);
      }}
      // Both ends of the press must be beside the layer: a selection dragged out of a field does not close it.
      onClick={(event) => {
        event.stopPropagation();
        if (pressedBeside.current && isBeside(event)) onLeave();
        pressedBeside.current = false;
      }}
      className={`adm-in fixed inset-0 overflow-hidden bg-adm-raised text-adm-body shadow-adm outline-none backdrop:bg-adm-scrim ${PLACE[place]}`}
    >
      {children}
    </dialog>
  );
}
