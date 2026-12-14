'use client';

import type { ActionSpec, ScreenRow } from '../frame';
import { useActionDesk } from './action-desk';
import { Icon } from './icon';
import { Menu, type MenuItem } from './menu';
import { buttonClass } from './primitives';

/** The "…" button with the actions that the given rows allow; nothing when there is none. */
export function ActionMenu({ module, actions, rows, label }: { module: string; actions: readonly ActionSpec[]; rows: readonly ScreenRow[]; /** What the button is for, read out: "Actions for order 1042". */ label: string }) {
  const desk = useActionDesk();
  const offered = actions.filter(
    (action) => rows.length > 0 && action.on !== 'module' && (action.on === 'rows' || rows.length === 1) && rows.every((row) => row.allowed.includes(action.id)),
  );
  if (offered.length === 0) return null;
  const item = (action: ActionSpec): MenuItem => ({
    id: action.id,
    label: action.label,
    icon: action.icon,
    danger: action.tone === 'danger',
    onSelect: () => desk.start({ module, action, rows }),
  });
  return (
    <Menu
      label={label}
      // What cannot be undone stands apart, at the end.
      groups={[offered.filter((a) => a.tone !== 'danger').map(item), offered.filter((a) => a.tone === 'danger').map(item)]}
      face={<Icon name="more" />}
      faceClass={`${buttonClass('quiet', true)} aria-expanded:bg-adm-sunk aria-expanded:text-adm-ink`}
    />
  );
}
