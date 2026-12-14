'use client';

import type { ActionSpec, ScreenRow } from '../frame';
import { useActionDesk } from '../ui/action-desk';
import { ActionMenu } from '../ui/action-menu';
import { useAdmin } from '../ui/context';
import { Button } from '../ui/primitives';
import { say } from './say';

/** The rows among these that this user may run the action on now. */
export const allowedRows = (action: ActionSpec, rows: readonly ScreenRow[]): ScreenRow[] => rows.filter((row) => row.allowed.includes(action.id));

/** An action as a button. Where it fits only some of the rows, the button says how many, and only those are sent. */
export function ActionButton({ module, action, rows, many, lead }: { module: string; action: ActionSpec; rows: readonly ScreenRow[]; many: string; /** The page's one filled button, where it has one. */ lead?: boolean }) {
  const { labels } = useAdmin();
  const desk = useActionDesk();
  const fit = allowedRows(action, rows);
  const busy = desk.running?.module === module && desk.running.action === action.id && fit.some((row) => desk.running?.ids.includes(row.row.id));
  return (
    <Button
      tone={lead && action.tone === 'primary' ? 'primary' : 'neutral'}
      icon={action.icon}
      busy={busy}
      disabled={fit.length === 0}
      title={fit.length === 0 ? say(labels.listNotAllowed, { many }) : undefined}
      onClick={() => desk.start({ module, action, rows: fit })}
      className={action.tone === 'danger' ? '!text-adm-bad' : undefined}
    >
      {action.label}
      {fit.length > 0 && fit.length < rows.length ? <span className="font-normal text-adm-muted">{fit.length}</span> : null}
    </Button>
  );
}

/** The first one or two as buttons, the rest behind "…". On a narrow page everything is behind "…" but the first. */
export function ActionRow({ module, actions, rows, many, label, lead }: { module: string; actions: readonly ActionSpec[]; rows: readonly ScreenRow[]; many: string; /** What the menu is for, read out. */ label: string; lead?: boolean }) {
  const [first, second, ...rest] = actions;
  return (
    <div className="flex items-center gap-2">
      {first ? <ActionButton module={module} action={first} rows={rows} many={many} lead={lead} /> : null}
      {second ? <div className="hidden @xl:block"><ActionButton module={module} action={second} rows={rows} many={many} lead={lead} /></div> : null}
      {second ? <div className="@xl:hidden"><ActionMenu module={module} actions={[second, ...rest]} rows={rows} label={label} /></div> : null}
      {rest.length ? <div className="hidden @xl:block"><ActionMenu module={module} actions={rest} rows={rows} label={label} /></div> : null}
    </div>
  );
}
