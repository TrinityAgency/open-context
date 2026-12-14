'use client';

import { useRef, useState } from 'react';

import type { Value } from '../admin-types';
import type { ScreenOf } from '../frame';
import { useActionDesk } from '../ui/action-desk';
import { useAdmin } from '../ui/context';
import { FieldInput } from '../ui/field-input';
import { Button } from '../ui/primitives';
import { useHold } from './leaving';
import { fill } from './text';
import { useFields } from './use-fields';

/** Settings: each section says on the left what it is about, its fields stand on the right. Saved as one. */
export function FormScreen({ screen }: { screen: ScreenOf<'form'> }) {
  const { labels } = useAdmin();
  const desk = useActionDesk();
  const form = useRef<HTMLFormElement>(null);
  const { sections, values, save, module } = screen;
  /** What was just saved, until the page comes back with it: no field jumps back to its old value meanwhile. */
  const [saved, setSaved] = useState<{ over: object; patch: Readonly<Record<string, Value>> } | null>(null);
  const [trouble, setTrouble] = useState<string | null>(null);

  const fields = sections.flatMap((section) => section.fields);
  const justSaved = saved?.over === values ? saved.patch : {};
  const state = useFields(fields, { ...values, ...justSaved }, { onlyChanged: true });
  const { changed } = state;
  useHold(state.unsaved);
  const busy = save !== null && desk.running?.module === module?.id && desk.running?.action === save.id;

  const submit = () => {
    if (!save || !module || busy || changed.length === 0) return;
    setTrouble(null);
    const input = state.read(form.current);
    if (!input) return;
    if (Object.keys(input).length === 0) {
      state.clear();
      return;
    }
    const before = document.activeElement;
    // The fields shut while it runs and the bar goes with the changes: the focus would be left nowhere.
    const giveBack = () => {
      if (document.activeElement !== document.body) return;
      const field = before instanceof HTMLElement && before.isConnected && !before.matches(':disabled') ? before : form.current;
      field?.focus({ preventScroll: true });
    };
    desk.start({
      module: module.id,
      // Everything was asked here: the desk has nothing left to ask for in the fields that stayed as they were.
      action: { ...save, input: [] },
      input,
      onResult: (result) => {
        window.requestAnimationFrame(giveBack);
        if (result.ok) {
          setSaved({ over: values, patch: { ...justSaved, ...input } });
          state.clear();
          return;
        }
        // Without a field to point at, the desk has already said it.
        if (!result.fields) return;
        setTrouble(result.message);
        state.refuse(result.fields, form.current);
      },
    });
  };

  return (
    <form
      ref={form}
      tabIndex={-1}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
      onKeyDown={(event) => {
        if (event.key !== 'Enter' || !(event.metaKey || event.ctrlKey)) return;
        event.preventDefault();
        submit();
      }}
      className="flex flex-1 flex-col border-t outline-none"
    >
      {save ? null : <p className="border-b bg-adm-alt px-4 py-2.5 text-adm-body sm:px-6">{labels.formReadOnly}</p>}
      <div className="flex-1">
        {sections.map((section) => (
          <section key={section.title} aria-label={section.title} className="grid gap-x-10 gap-y-5 border-b px-4 py-6 sm:px-6 lg:grid-cols-[minmax(0,260px)_minmax(0,480px)]">
            <div>
              <h2 className="font-adm-heading text-[14px] leading-5 font-semibold text-adm-ink">{section.title}</h2>
              {section.text ? <p className="mt-1 max-w-[52ch] text-adm-muted">{section.text}</p> : null}
            </div>
            <div className="flex min-w-0 flex-col gap-5">
              {section.fields.map((field) => (
                <FieldInput
                  key={field.key}
                  field={field}
                  value={state.valueOf(field.key)}
                  error={state.problems[field.key]}
                  disabled={!save || busy}
                  onChange={(value) => state.change(field, value)}
                  onLeave={() => state.leave(field)}
                />
              ))}
            </div>
          </section>
        ))}
      </div>
      {save && (changed.length > 0 || trouble) ? (
        <div className="adm-in sticky bottom-[var(--adm-bottom,0px)] z-10 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-adm-line-strong bg-adm-raised px-4 py-3 pb-[max(12px,env(safe-area-inset-bottom))] sm:px-6">
          <p role="status" className={`min-w-0 flex-1 basis-60 truncate ${trouble ? 'text-adm-bad' : 'text-adm-ink'}`}>
            {trouble ?? (changed.length === 1 ? fill(labels.formChangeOne, { name: changed[0]?.label ?? '' }) : fill(labels.formChangeMany, { count: changed.length, name: changed.map((field) => field.label).join(', ') }))}
          </p>
          <div className="flex gap-2 max-sm:w-full">
            <Button
              disabled={busy}
              className="max-sm:flex-1"
              onClick={() => {
                setTrouble(null);
                state.clear();
              }}
            >
              {labels.formDiscard}
            </Button>
            <Button type="submit" tone="primary" busy={busy} className="max-sm:flex-1">{save.label}</Button>
          </div>
        </div>
      ) : null}
    </form>
  );
}
