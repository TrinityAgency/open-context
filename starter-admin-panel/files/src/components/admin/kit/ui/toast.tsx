'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';

import { useAdmin } from './context';
import { Icon } from './icon';
import { IconButton, toneText } from './primitives';

export type ToastNote = { tone: 'good' | 'bad'; text: string; link?: { href: string; label: string } };
type Toast = ToastNote & { id: number };

const MOST = 3;
const STAYS = 6000;

// Outside React: a host may draw the whole admin anew for the next page, and the message of the action that led there
// must still be read.
let toasts: readonly Toast[] = [];
let last = 0;
const NONE: readonly Toast[] = [];
const listeners = new Set<() => void>();

const tell = (next: readonly Toast[]) => {
  toasts = next;
  for (const listener of listeners) listener();
};

/** Shows a message at the edge of the page. Good news goes by itself; a failure stays until it is closed. */
export function showToast(note: ToastNote): void {
  last += 1;
  tell([...toasts, { ...note, id: last }].slice(-MOST));
}

const dismiss = (id: number) => tell(toasts.filter((toast) => toast.id !== id));

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

function ToastLine({ toast }: { toast: Toast }) {
  const { Link, labels, address } = useAdmin();
  const [held, setHeld] = useState(false);
  const stays = held || toast.tone === 'bad';

  useEffect(() => {
    if (stays) return undefined;
    const timer = window.setTimeout(() => dismiss(toast.id), STAYS);
    return () => window.clearTimeout(timer);
  }, [stays, toast.id]);

  return (
    <li
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
      className="adm-in pointer-events-auto flex items-start gap-2.5 rounded-adm bg-adm-raised py-2 pr-1.5 pl-3 text-[13px] leading-5 text-adm-ink shadow-adm"
    >
      <Icon name={toast.tone === 'good' ? 'check' : 'alert'} size={16} className={`mt-[6px] ${toneText[toast.tone]}`} />
      <span className="min-w-0 flex-1 py-1 [overflow-wrap:anywhere]">{toast.text}</span>
      {/* Not while that very page is on screen: most hosts open it by themselves. */}
      {toast.link && toast.link.href.split('?')[0] !== address.path ? (
        <Link href={toast.link.href} onClick={() => dismiss(toast.id)} className="shrink-0 rounded-adm px-1.5 py-1 font-medium text-adm-brand-ink hover:underline">
          {toast.link.label}
        </Link>
      ) : null}
      <IconButton icon="close" label={labels.shellClose} onClick={() => dismiss(toast.id)} className="size-7! text-adm-muted" />
    </li>
  );
}

/** The place of the messages. It is always in the page, so a screen reader hears what arrives in it. */
export function Toasts() {
  const { labels } = useAdmin();
  const shown = useSyncExternalStore(subscribe, () => toasts, () => NONE);
  return (
    <section aria-label={labels.shellMessages} className="pointer-events-none fixed right-3 bottom-[calc(var(--adm-bottom,0px)+12px)] left-3 z-50 sm:right-5 sm:bottom-[calc(var(--adm-bottom,0px)+20px)] sm:left-auto sm:w-[380px]">
      <ul aria-live="polite" aria-relevant="additions" className="flex flex-col gap-2">
        {shown.map((toast) => (
          <ToastLine key={toast.id} toast={toast} />
        ))}
      </ul>
    </section>
  );
}
