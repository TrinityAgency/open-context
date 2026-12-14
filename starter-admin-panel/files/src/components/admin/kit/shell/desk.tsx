'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';

import type { ActionResult, Field, Value } from '../admin-types';
import type { Screen, ScreenRow } from '../frame';
import type { AdminLabels } from '../labels';
import { ActionDeskContext, type ActionCall, type ActionDesk } from '../ui/action-desk';
import { useAdmin } from '../ui/context';
import { FieldInput } from '../ui/field-input';
import { Icon } from '../ui/icon';
import { Layer } from '../ui/layer';
import { Button, IconButton, Key } from '../ui/primitives';
import { showToast } from '../ui/toast';
import { useHold } from './leaving';
import { actOn, fill } from './text';
import { saveKeys, useApple } from './use-apple';
import { useFields } from './use-fields';

type Values = Readonly<Record<string, Value>>;
type Refusal = Extract<ActionResult, { ok: false }>;

/** An action on its way: what is still to be typed, and the words it speaks with. */
type Asked = {
  call: ActionCall;
  fields: readonly Field[];
  /** "Refund 2 orders" */
  act: string;
  /** "Order 1042, Order 1043 and 3 more"; null for an action on no record. */
  targets: string | null;
  /** The answer to a first try that ran without asking: the form opens with it. */
  refused?: Refusal;
};

const idsOf = (call: ActionCall): string[] => (call.rows ?? []).map((row) => row.row.id);

/** The rows on the page now, which after a fresh load are newer than the ones the action was started on. */
const rowsOn = (screen: Screen): readonly ScreenRow[] => ('rows' in screen ? screen.rows : 'record' in screen ? [screen.record] : []);

/** The door's own sentences after which the page has to be loaded before anything else. An answer carries no other sign. */
const asksToLoad = (message: string, { changed, gone, outcomeUnknown, lookAgain }: AdminLabels): boolean =>
  message === changed || message === gone || message === outcomeUnknown || message.endsWith(lookAgain);

/**
 * Where an action stands whose records have changed since the page was loaded: the page is `behind`; the current values
 * are `loaded`, and it can be tried again; or the records are `gone` from the page or no longer allow it.
 */
type Freshness = 'behind' | 'loaded' | 'gone' | null;

/**
 * A word on the whole action, above the fields or the buttons. A button that shut while it ran, or went away with what
 * it was for, leaves the focus nowhere; then the message takes it, and the keys work on from here.
 */
function Notice({ bad = false, children }: { bad?: boolean; children: ReactNode }) {
  const box = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (document.activeElement === document.body) box.current?.focus();
  }, []);
  return (
    <p ref={box} tabIndex={-1} role={bad ? 'alert' : 'status'} className={`flex items-start gap-2 rounded-adm px-3 py-2 text-[13px] leading-5 ${bad ? 'bg-adm-bad-tint text-adm-bad' : 'bg-adm-info-tint text-adm-ink'}`}>
      <Icon name={bad ? 'alert' : 'check'} size={14} className="mt-[3px]" />
      <span className="min-w-0 [overflow-wrap:anywhere]">{children}</span>
    </p>
  );
}

/** The refusal, and where the page was only behind the way to catch up with it. */
function Refused({ trouble, freshness, kept = [], onLoad }: { trouble: string | null; freshness: Freshness; /** The fields someone has typed in. */ kept?: readonly Field[]; onLoad(): void }) {
  const { labels, pending } = useAdmin();
  if (freshness === 'gone') return <Notice key="gone" bad>{labels.deskNoLonger}</Notice>;
  if (freshness === 'loaded') return <Notice key="loaded">{[labels.deskLoaded, kept.length > 0 ? fill(labels.deskKept, { name: kept.map((field) => field.label).join(', ') }) : ''].join(' ').trim()}</Notice>;
  if (!trouble) return null;
  return (
    <div className="flex flex-col items-start gap-2">
      <Notice bad>{trouble}</Notice>
      {freshness === 'behind' ? <Button icon="refresh" busy={pending} onClick={onLoad}>{labels.deskLoadCurrent}</Button> : null}
    </div>
  );
}

type AskProps = {
  asked: Asked;
  /** The row as the page has it now, where the action is on one. */
  row: ScreenRow | undefined;
  freshness: Freshness;
  onLoad(): void;
  busy: boolean;
  /** Runs it; resolves with a refusal to show, or null when it went through and the layer is gone. */
  onRun(input: Values): Promise<Refusal | null>;
  onLeave(): void;
};

/** "Refund 2 orders?" The button names the act, so it can be read alone. */
function ConfirmLayer({ asked, freshness, onLoad, busy, onRun, onLeave }: AskProps) {
  const { labels } = useAdmin();
  const id = useId();
  const [trouble, setTrouble] = useState<string | null>(null);
  const { call, act, targets } = asked;
  const confirm = call.action.confirm;
  const danger = call.action.tone === 'danger';
  const many = (call.rows?.length ?? 0) > 1;
  return (
    <Layer place="middle" role="alertdialog" labelledBy={`${id}t`} describedBy={`${id}d`} onLeave={busy ? () => {} : onLeave}>
      <div className="flex flex-col gap-4 p-5">
        <div id={`${id}d`} className="flex flex-col gap-1.5">
          {/* The module's own question speaks of one record; for more the act and the count ask it. */}
          <h2 id={`${id}t`} className="font-adm-heading text-[16px] leading-6 font-semibold text-balance text-adm-ink">
            {many ? fill(labels.deskActAsk, { act }) : confirm?.title}
          </h2>
          {targets ? <p className="font-medium text-adm-ink [overflow-wrap:anywhere]">{targets}</p> : null}
          {confirm?.text ? <p className="text-adm-body">{confirm.text}</p> : null}
        </div>
        <Refused trouble={trouble} freshness={freshness} onLoad={onLoad} />
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          {/* The harmless answer has the focus: Enter by reflex refunds nothing. */}
          <Button data-autofocus={danger ? '' : undefined} disabled={busy} onClick={onLeave}>{labels.deskCancel}</Button>
          <Button
            tone={danger ? 'danger' : 'primary'}
            busy={busy}
            disabled={freshness === 'gone'}
            data-autofocus={danger ? undefined : ''}
            onClick={() => {
              setTrouble(null);
              void onRun(call.input ?? {}).then((refusal) => setTrouble(refusal?.message ?? null));
            }}
          >
            {act}
          </Button>
        </div>
      </div>
    </Layer>
  );
}

/** The action's fields in a drawer. */
function FormLayer({ asked, row, freshness, onLoad, busy, onRun, onLeave }: AskProps) {
  const { labels } = useAdmin();
  const apple = useApple();
  const id = useId();
  const form = useRef<HTMLFormElement>(null);
  const { call, fields, act, targets, refused } = asked;
  const [trouble, setTrouble] = useState(refused?.message ?? null);
  /** Someone wanted out with typed changes; the next try goes through. */
  const [leaving, setLeaving] = useState(false);
  /** Someone pressed save on a record they have not touched. */
  const [unchanged, setUnchanged] = useState(false);
  const { action } = call;

  // An edit starts from the one record and sends what differs from it. Several records have no common start.
  const state = useFields(fields, action.prefill && row ? row.row : {}, { onlyChanged: action.prefill === true, wrong: refused?.fields });
  useHold(state.unsaved);
  const danger = action.tone === 'danger';

  const leave = () => {
    if (busy) return;
    if (state.changed.length > 0 && !leaving) setLeaving(true);
    else onLeave();
  };
  const save = async () => {
    if (busy || freshness === 'gone') return;
    setLeaving(false);
    setTrouble(null);
    setUnchanged(false);
    const values = state.read(form.current);
    if (!values) return;
    if (action.prefill && Object.keys(values).length === 0 && !call.input) {
      setUnchanged(true);
      return;
    }
    const refusal = await onRun({ ...values, ...call.input });
    if (!refusal) return;
    setTrouble(refusal.message);
    // Only fields that stand here can show their error; the message above says the rest.
    const here = Object.entries(refusal.fields ?? {}).filter(([key]) => fields.some((field) => field.key === key));
    if (here.length > 0) state.refuse(Object.fromEntries(here), form.current);
  };

  return (
    <Layer place="right" labelledBy={`${id}t`} describedBy={targets ? `${id}d` : undefined} onLeave={leave}>
      <form
        ref={form}
        noValidate
        aria-busy={busy || undefined}
        onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}
        onKeyDown={(event) => {
          if (event.key !== 'Enter' || !(event.metaKey || event.ctrlKey)) return;
          event.preventDefault();
          void save();
        }}
        className="flex h-full flex-col"
      >
        <header className="flex shrink-0 items-center justify-between gap-3 border-b py-2 pr-2 pl-5">
          <div className="min-w-0 py-1 pointer-coarse:py-0">
            <h2 id={`${id}t`} className="truncate font-adm-heading text-[16px] leading-6 font-semibold text-adm-ink">{action.label}</h2>
            {targets ? <p id={`${id}d`} className="truncate text-adm-muted">{targets}</p> : null}
          </div>
          <IconButton icon="close" label={labels.shellClose} onClick={leave} />
        </header>
        <div className="adm-scroll flex min-h-0 flex-1 flex-col gap-5 px-5 py-5">
          {/* Said once: not here when a field already says the same. */}
          <Refused trouble={trouble && Object.values(state.problems).includes(trouble) ? null : trouble} freshness={freshness} kept={state.changed} onLoad={onLoad} />
          {unchanged ? <Notice>{labels.nothingChanged}</Notice> : null}
          {action.confirm?.text ? <p className="text-adm-body">{action.confirm.text}</p> : null}
          {fields.map((field, index) => (
            <FieldInput
              key={field.key}
              field={field}
              value={state.valueOf(field.key)}
              error={state.problems[field.key]}
              disabled={busy}
              markOptional
              first={index === 0}
              onChange={(value) => {
                setLeaving(false);
                setUnchanged(false);
                state.change(field, value);
              }}
              onLeave={() => state.leave(field)}
            />
          ))}
        </div>
        <footer className="shrink-0 border-t bg-adm-alt px-5 py-3 pb-[max(12px,env(safe-area-inset-bottom))]">
          {leaving ? (
            <div role="alert" className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5">
              <p className="font-medium text-adm-ink">{labels.deskLeaveAsk}</p>
              <div className="flex gap-2">
                <Button onClick={() => setLeaving(false)}>{labels.deskLeaveKeep}</Button>
                <Button tone="danger" onClick={onLeave}>{labels.deskLeaveDrop}</Button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-end gap-2">
              <span className="mr-auto hidden items-center gap-1 text-[12px] text-adm-muted sm:flex" aria-hidden="true">
                {saveKeys(apple, labels).map((key) => <Key key={key}>{key}</Key>)}
              </span>
              <Button disabled={busy} onClick={leave} className="flex-1 sm:flex-none">{labels.deskCancel}</Button>
              <Button type="submit" tone={danger ? 'danger' : 'primary'} busy={busy} disabled={freshness === 'gone'} className="flex-1 sm:flex-none">
                {action.prefill ? labels.deskSaveChanges : act}
              </Button>
            </div>
          )}
        </footer>
      </form>
    </Layer>
  );
}

/** Holds the one action that is being asked or run, and shows what came of it. */
export function ActionDeskProvider({ screen, children }: { screen: Screen; children: ReactNode }) {
  const { run, setQuery, address, labels, frame } = useAdmin();
  const [asked, setAsked] = useState<Asked | null>(null);
  /** Set by a refusal because of older values; `from` is the page on screen when the current ones were asked for. */
  const [behind, setBehind] = useState<{ from: Screen | null } | null>(null);
  const [running, setRunning] = useState<ActionDesk['running']>(null);

  const carryOut = async (call: ActionCall, input: Values): Promise<ActionResult> => {
    const ids = idsOf(call);
    setRunning({ module: call.module, action: call.action.id, ids });
    let result: ActionResult;
    try {
      result = await run({ module: call.module, action: call.action.id, ids, input, ...(call.expect && { expect: { ...call.expect } }) });
    } catch {
      result = { ok: false, message: labels.outcomeUnknown };
    }
    setRunning(null);
    setBehind(!result.ok && asksToLoad(result.message, labels) ? { from: null } : null);
    if (result.ok) {
      const { summary, href } = result;
      const inside = `${frame.base}/${call.module}`;
      showToast({ tone: 'good', text: summary, link: href === undefined ? undefined : { label: labels.deskOpen, href: href.startsWith(`${frame.base}/`) ? href : inside + href } });
    }
    return result;
  };

  // The page asked for is there as soon as another one is drawn; one that failed to load has nothing current to show.
  const isLoaded = behind !== null && behind.from !== null && behind.from !== screen && screen.view !== 'failed';
  const current = (asked?.call.rows ?? []).map((old) => rowsOn(screen).find((row) => row.row.id === old.row.id));
  const isGone = isLoaded && current.some((row) => !row?.allowed.includes(asked?.call.action.id ?? ''));
  const freshness: Freshness = behind === null ? null : isGone ? 'gone' : isLoaded ? 'loaded' : 'behind';
  const load = () => {
    setBehind({ from: screen });
    // The same page once more. Through its query, because a host replaces the address for the words searched for, where
    // `go` would add a step to "back"; and with the page number, which would else start again at the first.
    const { q = null, page = null } = address.query;
    setQuery({ q, page });
  };

  const start = (call: ActionCall) => {
    const { action, input = {}, rows = [] } = call;
    const fields = action.input.filter((field) => !(field.key in input));
    // Only a screen of this module knows what its records are called.
    const names = 'resource' in screen && screen.module?.id === call.module ? screen.resource : null;
    const titles = rows.map(({ row }) => String((names ? row[names.titleKey] : null) ?? row.id));
    const shown = titles.slice(0, 3).join(', ');
    const request: Asked = {
      call,
      fields,
      act: actOn(action.label, rows.length, names, labels),
      targets: rows.length === 0 ? null : titles.length > 3 ? `${shown} ${fill(labels.deskAndMore, { count: titles.length - 3 })}` : shown,
    };
    // Where something is already known (a dropped card), only what must still be filled in is worth a question.
    const open = call.input ? fields.filter((field) => field.edit?.required) : fields;
    if (open.length > 0 || action.confirm) {
      setAsked(request);
      return;
    }
    void carryOut(call, input).then((result) => {
      // It turned out that more is needed after all ("Say why the deal was lost"): now it is asked.
      if (!result.ok && fields.some((field) => result.fields?.[field.key])) {
        setAsked({ ...request, refused: result });
        return;
      }
      // A page that takes the result itself and has the wrong fields in sight shows them there.
      if (!result.ok && !(call.onResult && result.fields)) showToast({ tone: 'bad', text: result.message });
      call.onResult?.(result);
    });
  };

  const AskLayer = asked && asked.fields.length > 0 ? FormLayer : ConfirmLayer;
  return (
    <ActionDeskContext value={{ start, running }}>
      {children}
      {asked ? (
        <AskLayer
          asked={asked}
          row={asked.call.rows?.length === 1 ? (current[0] ?? asked.call.rows[0]) : undefined}
          freshness={freshness}
          onLoad={load}
          busy={running !== null}
          onLeave={() => {
            setAsked(null);
            setBehind(null);
            asked.call.onCancel?.();
          }}
          onRun={async (input) => {
            const { call } = asked;
            // Decided anew on the current values, so it is these the door has to find, not the ones from before.
            const expect = call.expect && isLoaded ? Object.fromEntries(Object.keys(call.expect).map((key) => [key, current[0]?.row[key] ?? null])) : call.expect;
            const result = await carryOut({ ...call, expect }, input);
            if (!result.ok) return result;
            setAsked(null);
            asked.call.onResult?.(result);
            return null;
          }}
        />
      ) : null}
    </ActionDeskContext>
  );
}
