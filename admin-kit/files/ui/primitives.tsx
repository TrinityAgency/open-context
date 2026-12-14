import type { ButtonHTMLAttributes, ReactNode } from 'react';

import type { IconName, Tone } from '../admin-types';
import { Icon } from './icon';

const join = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

/* ── Button ─────────────────────────────────────────────────────────────────────────────────────────────────────── */

export type ButtonTone = 'neutral' | 'primary' | 'danger' | 'quiet';

const BUTTON: Record<ButtonTone, string> = {
  neutral: 'border border-adm-line-strong bg-adm-surface text-adm-ink hover:bg-adm-sunk',
  primary: 'bg-adm-brand text-adm-on-brand hover:bg-adm-brand-hover',
  danger: 'bg-adm-bad-fill text-white hover:opacity-90',
  quiet: 'text-adm-body hover:bg-adm-sunk hover:text-adm-ink',
};

/** The shape of a button, for a link that looks like one. */
export const buttonClass = (tone: ButtonTone = 'neutral', square = false): string =>
  join(
    'inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-adm text-[13px] leading-none font-medium whitespace-nowrap transition-colors duration-100 select-none pointer-coarse:h-10',
    square ? 'w-8 pointer-coarse:w-10' : 'px-3',
    BUTTON[tone],
    'disabled:opacity-50',
  );

export function Button({ tone = 'neutral', icon, busy = false, children, className, type = 'button', disabled, ...rest }: { tone?: ButtonTone; icon?: IconName; busy?: boolean } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type={type} disabled={disabled || busy} aria-busy={busy || undefined} className={join(buttonClass(tone), className)} {...rest}>
      {busy ? <Icon name="refresh" size={14} className="animate-spin" /> : icon ? <Icon name={icon} size={14} /> : null}
      {children}
    </button>
  );
}

/** A button that is only an icon: `label` is what it does, read out and shown as its title. */
export function IconButton({ icon, label, tone = 'quiet', className, type = 'button', ...rest }: { icon: IconName; label: string; tone?: ButtonTone } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'>) {
  return (
    <button type={type} aria-label={label} title={label} className={join(buttonClass(tone, true), className)} {...rest}>
      <Icon name={icon} />
    </button>
  );
}

/* ── Tag: a state, always in words ──────────────────────────────────────────────────────────────────────────────── */

const TAG: Record<Tone, string> = {
  neutral: 'bg-adm-sunk text-adm-body',
  good: 'bg-adm-good-tint text-adm-good',
  warn: 'bg-adm-warn-tint text-adm-warn',
  bad: 'bg-adm-bad-tint text-adm-bad',
  info: 'bg-adm-info-tint text-adm-info',
};

export const toneText: Record<Tone, string> = {
  neutral: 'text-adm-muted', good: 'text-adm-good', warn: 'text-adm-warn', bad: 'text-adm-bad', info: 'text-adm-info',
};

export function Tag({ tone = 'neutral', dot = true, children }: { tone?: Tone; dot?: boolean; children: ReactNode }) {
  return (
    <span className={join('inline-flex h-5 max-w-full items-center gap-1.5 rounded-adm px-1.5 text-[12px] leading-none font-medium whitespace-nowrap', TAG[tone])}>
      {dot ? <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-current" /> : null}
      <span className="truncate">{children}</span>
    </span>
  );
}

/* ── Small things ───────────────────────────────────────────────────────────────────────────────────────────────── */

const initials = (name: string): string => {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const last = words.length > 1 ? words.at(-1) : undefined;
  return `${words[0]?.[0] ?? ''}${last?.[0] ?? ''}`.toUpperCase();
};

/** A person's initials. The name stands beside it or in the control's label. */
export function Initials({ name, size = 20 }: { name: string; size?: number }) {
  return (
    <span
      aria-hidden="true"
      className="inline-flex shrink-0 items-center justify-center rounded-full bg-adm-sunk font-semibold text-adm-body"
      style={{ width: size, height: size, fontSize: Math.max(9, Math.round(size * 0.42)), lineHeight: 1 }}
    >
      {initials(name)}
    </span>
  );
}

export function Key({ children }: { children: ReactNode }) {
  return (
    <kbd className="inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-[3px] border border-adm-line-strong bg-adm-alt px-1 font-adm text-[11px] leading-none font-medium text-adm-muted">
      {children}
    </kbd>
  );
}

/** Nothing here yet: says what will be, and carries the action that starts it. */
export function Empty({ title, text, children }: { title: string; text?: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-1 px-4 py-10 sm:px-6">
      <p className="text-[14px] font-semibold text-adm-ink">{title}</p>
      {text ? <p className="max-w-[52ch] text-adm-muted">{text}</p> : null}
      {children ? <div className="mt-3 flex flex-wrap gap-2">{children}</div> : null}
    </div>
  );
}

/** A still grey bar in the place of a value that is on its way. */
export function Bone({ className }: { className?: string }) {
  return <span aria-hidden="true" className={join('block h-3 rounded-adm bg-adm-sunk', className)} />;
}
