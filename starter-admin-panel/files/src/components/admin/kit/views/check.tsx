'use client';

import type { MouseEvent } from 'react';

import { Icon } from '../ui/icon';

/** A box to tick. The browser's own control underneath, drawn the same everywhere; `mixed` is neither yes nor no. */
export function Check({ checked, mixed = false, label, onChange, onClick, tabIndex }: {
  checked: boolean;
  mixed?: boolean;
  /** Left out when a <label> around it names it. */
  label?: string;
  onChange: (checked: boolean) => void;
  /** Runs before onChange: a list reads the Shift key here. */
  onClick?: (event: MouseEvent) => void;
  tabIndex?: number;
}) {
  return (
    <span className="relative inline-flex size-4 shrink-0">
      <input
        type="checkbox"
        ref={(node) => { if (node) node.indeterminate = mixed; }}
        checked={checked}
        aria-label={label}
        tabIndex={tabIndex}
        onClick={onClick}
        onChange={(event) => onChange(event.target.checked)}
        className="m-0 size-4 cursor-pointer appearance-none rounded-[3px] border border-[color-mix(in_oklab,var(--adm-ink)_46%,var(--adm-surface))] bg-adm-surface checked:border-adm-brand checked:bg-adm-brand indeterminate:border-adm-brand indeterminate:bg-adm-brand"
      />
      {checked || mixed ? <Icon name={mixed ? 'minus' : 'check'} size={12} className="pointer-events-none absolute inset-0.5 text-adm-on-brand" /> : null}
    </span>
  );
}
