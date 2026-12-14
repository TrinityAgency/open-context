'use client';

import { useCallback, useId, useRef, useState, type ReactNode } from 'react';

import { Hanging } from '../ui/menu';

const CONTROLS = 'button:not(:disabled), a[href], input:not(:disabled)';

/** A button with a small layer of controls under it (checks, links). For a list of commands there is `Menu`. */
export function Drop({ label, face, faceClass, faceLabel, align = 'start', className = '', children }: {
  /** What the layer holds, read out. */
  label: string;
  face: ReactNode;
  faceClass: string;
  /** Only where the face says too little by itself. */
  faceLabel?: string;
  align?: 'start' | 'end';
  className?: string;
  children: ReactNode;
}) {
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  // The layer takes the focus as it appears, so the keys work in it at once.
  const enter = useCallback((node: HTMLDivElement | null) => {
    if (node) requestAnimationFrame(() => (node.querySelector<HTMLElement>(CONTROLS) ?? node).focus({ preventScroll: true }));
  }, []);
  return (
    <>
      <button ref={button} type="button" aria-label={faceLabel} aria-haspopup="dialog" aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => setOpen(!open)} className={faceClass}>
        {face}
      </button>
      {open ? (
        <Hanging anchor={button} onClose={close} align={align} className={className}>
          <div
            ref={enter}
            id={id}
            role="dialog"
            aria-label={label}
            tabIndex={-1}
            className="p-1 outline-none"
            onBlur={(event) => {
              const to = event.relatedTarget;
              if (to && !event.currentTarget.contains(to) && to !== button.current) close();
            }}
            onKeyDown={(event) => {
              event.stopPropagation();
              if (event.key === 'Escape') {
                event.preventDefault();
                button.current?.focus();
                close();
                return;
              }
              if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
              event.preventDefault();
              const all = [...event.currentTarget.querySelectorAll<HTMLElement>(CONTROLS)];
              const here = all.indexOf(document.activeElement as HTMLElement);
              all[(here + (event.key === 'ArrowDown' ? 1 : -1) + all.length) % all.length]?.focus();
            }}
          >
            {children}
          </div>
        </Hanging>
      ) : null}
    </>
  );
}
