'use client';

import { useId, useState, type ReactNode } from 'react';

import type { Field, Scalar, Value } from '../admin-types';
import { useAdmin } from './context';
import { isEmpty, isFigure, readFigure, readMoment, sameValue, writeDay, writeFigure, writeMoment, type Place } from './field-value';
import { Icon } from './icon';

export type FieldInputProps = {
  field: Field;
  value: Value | undefined;
  onChange(value: Value): void;
  /** The person left the field: the moment to check it. */
  onLeave?(): void;
  error?: string | null;
  disabled?: boolean;
  /** Says "optional" beside the label of a field that may stay empty. */
  markOptional?: boolean;
  /** The layer it stands in gives it the focus when it opens. */
  first?: boolean;
};

/** What ties a control to its label, its help and its error. */
type Wired = { id: string; disabled?: boolean; 'aria-invalid'?: true; 'aria-describedby'?: string; 'aria-required'?: true; 'data-autofocus'?: '' };

/** Kinds that cannot be typed: they are made from other values. */
const UNTYPED: readonly Field['kind'][] = ['trend', 'lines'];

const TEXT: Partial<Record<Field['kind'], { type: string; inputMode?: 'email' | 'tel' | 'url' }>> = {
  email: { type: 'email', inputMode: 'email' },
  phone: { type: 'tel', inputMode: 'tel' },
  url: { type: 'url', inputMode: 'url' },
};

const asText = (value: Value | undefined): string => (typeof value === 'string' || typeof value === 'number' ? String(value) : '');
const asList = (value: Value | undefined): Scalar[] => (Array.isArray(value) ? (value as Scalar[]) : []);

/** The currency sign or the unit, beside the figure where this language puts it. */
function affix(field: Field, { locale, currency }: Place): { before?: string; after?: string } {
  if (field.kind === 'percent') return { after: '%' };
  if (field.kind !== 'money') return field.unit ? { after: field.unit } : {};
  const parts = new Intl.NumberFormat(locale, { style: 'currency', currency }).formatToParts(1);
  const sign = parts.find((part) => part.type === 'currency')?.value ?? currency;
  return parts[0]?.type === 'currency' ? { before: sign } : { after: sign };
}

/** Figures are kept as numbers and typed as text: while someone types "12," the text must stay as it is. */
function FigureInput({ field, value, place, onChange, onLeave, ...rest }: Wired & { field: Field; value: Value | undefined; place: Place; onChange(value: Value): void; onLeave?(): void }) {
  const [typed, setTyped] = useState(() => writeFigure(value, field.kind, place));
  // The text holds as long as it means the value; a value from outside (Discard, a fresh load) replaces it.
  const shown = sameValue(readFigure(typed, field.kind, place), value) ? typed : writeFigure(value, field.kind, place);
  const { before, after } = affix(field, place);
  const sign = 'pointer-events-none absolute inset-y-0 flex items-center text-[13px] text-adm-muted';
  // Room for the sign, by its length: "€", "CHF", "pcs".
  const room = (text: string) => `${text.length + 2.25}ch`;
  return (
    <span className="relative block max-w-[200px]">
      {before ? <span aria-hidden="true" className={`${sign} left-2.5`}>{before}</span> : null}
      <input
        {...rest}
        type="text"
        // The number keys of a phone have no minus: they come only where none can be needed.
        inputMode={(field.edit?.min ?? -1) >= 0 ? 'decimal' : 'text'}
        autoComplete="off"
        placeholder={field.edit?.placeholder}
        value={shown}
        onChange={(event) => {
          setTyped(event.target.value);
          onChange(readFigure(event.target.value, field.kind, place));
        }}
        onBlur={() => {
          setTyped(writeFigure(value, field.kind, place));
          onLeave?.();
        }}
        className="adm-field"
        style={{ paddingLeft: before ? room(before) : undefined, paddingRight: after ? room(after) : undefined }}
      />
      {after ? <span aria-hidden="true" className={`${sign} right-2.5`}>{after}</span> : null}
    </span>
  );
}

/** Free words, typed with commas between them. */
function WordsInput({ value, onChange, onLeave, placeholder, ...rest }: Wired & { value: Value | undefined; onChange(value: Value): void; onLeave?(): void; placeholder?: string }) {
  const read = (text: string) => text.split(',').map((word) => word.trim()).filter(Boolean);
  const write = (words: readonly Scalar[]) => words.join(', ');
  const [typed, setTyped] = useState(() => write(asList(value)));
  const shown = sameValue(read(typed), value) ? typed : write(asList(value));
  return (
    <input
      {...rest}
      type="text"
      autoComplete="off"
      placeholder={placeholder}
      value={shown}
      onChange={(event) => {
        setTyped(event.target.value);
        onChange(read(event.target.value));
      }}
      onBlur={onLeave}
      className="adm-field"
    />
  );
}

// The frame is the one of every other field; only what is inside is a choice.
const CHIP =
  'adm-field relative inline-flex w-auto cursor-pointer items-center justify-center px-3 text-[13px] leading-none select-none has-focus-visible:z-10 has-focus-visible:outline-2 has-focus-visible:outline-offset-1 has-focus-visible:outline-(color:--adm-focus) has-disabled:cursor-not-allowed has-disabled:opacity-60';
/** Lies over its chip unseen, so a press, the label and the keyboard all reach the browser's own control. */
const OVER = 'absolute inset-0 size-full cursor-[inherit] opacity-0';

/** A field with its label, its help and what is wrong with it, for every kind that can be typed. */
export function FieldInput({ field, value, onChange, onLeave, error, disabled, markOptional, first }: FieldInputProps) {
  const { frame, labels } = useAdmin();
  const id = useId();
  if (UNTYPED.includes(field.kind)) return null;

  const { kind, label } = field;
  // What is retired is not offered, but a record that holds it shows it.
  const options = field.options?.filter((option) => !option.retired || value === option.value || asList(value).includes(option.value));
  const rules = field.edit ?? {};
  const place: Place = frame;
  const help = rules.help ?? (kind === 'tags' && !options ? labels.fieldTagsHelp : undefined);
  const described = [error ? `${id}e` : '', help ? `${id}h` : ''].filter(Boolean).join(' ') || undefined;
  const wired: Wired = {
    id,
    disabled,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': described,
    'aria-required': rules.required ? true : undefined,
    'data-autofocus': first ? '' : undefined,
  };

  // A few short answers stand side by side; more of them, or long ones, fold into the browser's own list.
  const inRow = kind === 'status' && options !== undefined && options.length <= 4 && options.reduce((sum, o) => sum + o.label.length, 0) <= 28;
  const asGroup = inRow || (kind === 'tags' && options !== undefined);

  let control: ReactNode;
  if (isFigure(kind)) {
    control = <FigureInput {...wired} field={field} value={value} place={place} onChange={onChange} onLeave={onLeave} />;
  } else if (kind === 'longtext') {
    control = (
      <textarea {...wired} rows={4} placeholder={rules.placeholder} value={asText(value)} onChange={(e) => onChange(e.target.value)} onBlur={onLeave} className="adm-field field-sizing-content max-h-[40dvh]" />
    );
  } else if (kind === 'date') {
    control = <input {...wired} type="date" value={writeDay(value, place.timeZone)} onChange={(e) => onChange(e.target.value || null)} onBlur={onLeave} className="adm-field max-w-[200px]" />;
  } else if (kind === 'datetime') {
    control = <input {...wired} type="datetime-local" value={writeMoment(value, place.timeZone)} onChange={(e) => onChange(readMoment(e.target.value, place.timeZone))} onBlur={onLeave} className="adm-field max-w-[260px]" />;
  } else if (kind === 'boolean') {
    control = (
      <span className="flex h-8 items-center gap-2.5 pointer-coarse:h-10">
        <input
          {...wired}
          type="checkbox"
          role="switch"
          checked={value === true}
          onChange={(e) => onChange(e.target.checked)}
          onBlur={onLeave}
          className="relative m-0 h-5 w-9 shrink-0 cursor-pointer appearance-none rounded-full bg-adm-muted transition-colors duration-100 before:absolute before:top-0.5 before:left-0.5 before:size-4 before:rounded-full before:bg-adm-surface before:transition-transform before:duration-100 checked:bg-adm-brand checked:before:translate-x-4 checked:before:bg-adm-on-brand disabled:cursor-not-allowed disabled:opacity-60"
        />
        <span aria-hidden="true">{value === true ? labels.fieldOn : labels.fieldOff}</span>
      </span>
    );
  } else if (inRow) {
    control = (
      <span className="inline-flex max-w-full overflow-visible">
        {options.map((option, index) => (
          <label
            key={option.value}
            className={`${CHIP} -ml-px rounded-none first:ml-0 first:rounded-l-adm last:rounded-r-adm ${value === option.value ? 'z-[1] border-adm-brand bg-adm-brand-tint font-medium text-adm-brand-ink' : 'text-adm-body hover:bg-adm-sunk'}`}
          >
            <input
              type="radio"
              name={id}
              value={option.value}
              checked={value === option.value}
              disabled={disabled}
              data-autofocus={first && index === 0 ? '' : undefined}
              onChange={() => onChange(option.value)}
              className={OVER}
            />
            {option.label}
          </label>
        ))}
      </span>
    );
  } else if (kind === 'status') {
    control = (
      <span className="relative block max-w-[320px]">
        <select {...wired} value={asText(value)} onChange={(e) => onChange(e.target.value || null)} onBlur={onLeave} className="adm-field appearance-none pr-8">
          {rules.required && !isEmpty(value) ? null : <option value="">{rules.required ? labels.fieldChoose : labels.fieldNone}</option>}
          {options?.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>
        <Icon name="chevron-down" size={14} className="pointer-events-none absolute inset-y-0 right-2.5 my-auto text-adm-muted" />
      </span>
    );
  } else if (kind === 'tags' && options) {
    const chosen = asList(value);
    control = (
      <span className="flex flex-wrap gap-1.5">
        {options.map((option, index) => {
          const on = chosen.includes(option.value);
          return (
            <label key={option.value} className={`${CHIP} gap-1.5 ${on ? 'border-adm-brand bg-adm-brand-tint font-medium text-adm-brand-ink' : 'text-adm-body hover:bg-adm-sunk'}`}>
              <input
                type="checkbox"
                checked={on}
                disabled={disabled}
                data-autofocus={first && index === 0 ? '' : undefined}
                // In the order of the options, so the same choice is the same value.
                onChange={() => onChange(options.map((o) => o.value).filter((v) => (v === option.value ? !on : chosen.includes(v))))}
                className={OVER}
              />
              {on ? <Icon name="check" size={12} /> : null}
              {option.label}
            </label>
          );
        })}
      </span>
    );
  } else if (kind === 'tags') {
    control = <WordsInput {...wired} value={value} onChange={onChange} onLeave={onLeave} placeholder={rules.placeholder} />;
  } else {
    const { type = 'text', inputMode } = TEXT[kind] ?? {};
    control = (
      <input
        {...wired}
        type={type}
        inputMode={inputMode}
        // These are the data of others: the browser must not offer the person's own name and address.
        autoComplete="off"
        spellCheck={kind === 'text' ? undefined : false}
        placeholder={rules.placeholder}
        value={asText(value)}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onLeave}
        className={`adm-field ${kind === 'code' ? 'font-mono' : ''}`}
      />
    );
  }

  const name = (
    <>
      {label}
      {markOptional && !rules.required && !error && kind !== 'boolean' ? <span className="ml-1.5 font-normal text-adm-muted">{labels.fieldOptional}</span> : null}
    </>
  );
  const nameClass = 'mb-1.5 block p-0 text-[13px] leading-5 font-medium text-adm-ink';
  const notes = (
    <>
      {error ? (
        <p id={`${id}e`} className="mt-1.5 flex items-start gap-1.5 text-[12px] leading-4 text-adm-bad">
          <Icon name="alert" size={12} className="mt-0.5" />
          {error}
        </p>
      ) : null}
      {help ? <p id={`${id}h`} className="mt-1.5 text-[12px] leading-4 text-adm-muted">{help}</p> : null}
    </>
  );

  return asGroup ? (
    <fieldset
      data-field={field.key}
      role={inRow ? 'radiogroup' : undefined}
      aria-describedby={described}
      aria-required={inRow && rules.required ? true : undefined}
      aria-invalid={inRow && error ? true : undefined}
      className="min-w-0"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) onLeave?.();
      }}
    >
      <legend className={nameClass}>{name}</legend>
      {control}
      {notes}
    </fieldset>
  ) : (
    <div data-field={field.key} className="min-w-0">
      <label htmlFor={id} className={nameClass}>{name}</label>
      {control}
      {notes}
    </div>
  );
}

/** Puts the focus on the first of these fields inside `form`, after their errors have been drawn. */
export function focusField(form: HTMLElement | null, keys: readonly string[]): void {
  const boxes = [...(form?.querySelectorAll<HTMLElement>('[data-field]') ?? [])];
  const box = boxes.find((el) => keys.includes(el.dataset.field ?? ''));
  (box?.querySelector<HTMLElement>('input:checked') ?? box?.querySelector<HTMLElement>('input, select, textarea'))?.focus();
}
