'use client';

import type { Field } from '../admin-types';
import { useAdmin } from '../ui/context';
import { Icon } from '../ui/icon';
import { buttonClass, toneText } from '../ui/primitives';
import { Check } from './check';
import { Drop } from './drop';
import { say } from './say';

type Choice = { value: string; label: string; tone?: 'neutral' | 'good' | 'warn' | 'bad' | 'info' };
export type Filter = { field: Field; choices: Choice[]; active: string[] };

/** The filters of a list: every filterable field that has a known set of values, with what the address holds now. */
export function useFilters(fields: readonly Field[]): { filters: Filter[]; active: number; set: (field: string, values: readonly string[]) => void; clear: Record<string, null> } {
  const { address, labels, setQuery } = useAdmin();
  const filters = fields.flatMap((field): Filter[] => {
    if (!field.filterable) return [];
    const choices: Choice[] = field.kind === 'boolean' ? [{ value: 'true', label: labels.cellYes }, { value: 'false', label: labels.cellNo }] : [...(field.options ?? [])];
    const active = (address.query[`f.${field.key}`] ?? '').split(',').filter(Boolean);
    return choices.length ? [{ field, choices, active }] : [];
  });
  return {
    filters,
    active: filters.reduce((sum, filter) => sum + filter.active.length, 0),
    set: (field, values) => setQuery({ [`f.${field}`]: values.length ? values.join(',') : null }),
    clear: Object.fromEntries(filters.map((filter) => [`f.${filter.field.key}`, null])),
  };
}

const toggle = (active: readonly string[], value: string, on: boolean): string[] => (on ? [...active, value] : active.filter((v) => v !== value));

function Choices({ filter, set }: { filter: Filter; set: (field: string, values: readonly string[]) => void }) {
  return filter.choices.map((choice) => (
    <label key={choice.value} className="flex min-h-8 cursor-pointer items-center gap-2.5 rounded-[calc(var(--adm-radius)-1px)] px-2 text-adm-body hover:bg-adm-sunk hover:text-adm-ink pointer-coarse:min-h-11">
      <Check checked={filter.active.includes(choice.value)} onChange={(on) => set(filter.field.key, toggle(filter.active, choice.value, on))} />
      {choice.tone ? <span aria-hidden="true" className={`size-1.5 shrink-0 rounded-full bg-current ${toneText[choice.tone]}`} /> : null}
      <span className="truncate">{choice.label}</span>
    </label>
  ));
}

/** One menu per field on a wide page, one for all of them on a narrow one. */
export function FilterMenus({ filters, set, active }: { filters: readonly Filter[]; set: (field: string, values: readonly string[]) => void; active: number }) {
  const { labels } = useAdmin();
  return (
    <>
      {filters.map((filter) => (
        <div key={filter.field.key} className="hidden @2xl:block">
          <Drop
            label={say(labels.listFilterBy, { field: filter.field.label })}
            faceLabel={say(labels.listFilterBy, { field: filter.field.label })}
            faceClass={`${buttonClass('neutral')} aria-expanded:bg-adm-sunk`}
            face={<>{filter.field.label}<Icon name="chevron-down" size={12} className="text-adm-muted" /></>}
            className="w-52"
          >
            <Choices filter={filter} set={set} />
          </Drop>
        </div>
      ))}
      <div className="@2xl:hidden">
        <Drop
          label={labels.listFilter}
          align="end"
          faceClass={`${buttonClass('neutral')} aria-expanded:bg-adm-sunk`}
          face={<><Icon name="filter" size={14} />{labels.listFilter}{active ? <span className="text-adm-muted">{active}</span> : null}</>}
          className="w-70 max-w-[calc(100vw-16px)]"
        >
          {filters.map((filter) => (
            <fieldset key={filter.field.key} className="py-1">
              <legend className="adm-label px-2 py-1">{filter.field.label}</legend>
              <Choices filter={filter} set={set} />
            </fieldset>
          ))}
        </Drop>
      </div>
    </>
  );
}

/** What is filtered by now, each to be taken away with one click. */
export function FilterChips({ filters, set, onClear }: { filters: readonly Filter[]; set: (field: string, values: readonly string[]) => void; onClear: () => void }) {
  const { labels } = useAdmin();
  const chips = filters.flatMap((filter) => filter.active.map((value) => ({ filter, value, label: filter.choices.find((c) => c.value === value)?.label ?? value })));
  if (chips.length === 0) return null;
  return (
    <>
      {chips.map(({ filter, value, label }) => (
        <button
          key={`${filter.field.key}.${value}`}
          type="button"
          onClick={() => set(filter.field.key, toggle(filter.active, value, false))}
          aria-label={say(labels.listChipRemove, { field: filter.field.label, value: label })}
          className="inline-flex h-7 max-w-full items-center gap-1.5 rounded-adm bg-adm-sunk pr-1.5 pl-2 text-[12px] text-adm-ink hover:bg-adm-line pointer-coarse:h-10"
        >
          <span className="truncate"><span className="text-adm-muted">{filter.field.label}</span> {label}</span>
          <Icon name="close" size={12} className="text-adm-muted" />
        </button>
      ))}
      <button type="button" onClick={onClear} className="h-7 rounded-adm px-1.5 text-[12px] font-medium text-adm-muted hover:text-adm-ink pointer-coarse:h-10">{labels.listClear}</button>
    </>
  );
}
