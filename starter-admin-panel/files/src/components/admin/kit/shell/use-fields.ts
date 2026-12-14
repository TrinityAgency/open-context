'use client';

import { useState } from 'react';
import { flushSync } from 'react-dom';

import type { Field, Value } from '../admin-types';
import { checkInput } from '../conductor/input';
import { useAdmin } from '../ui/context';
import { focusField } from '../ui/field-input';
import { figureExample, isEmpty, isFigure, sameValue } from '../ui/field-value';
import { fill } from './text';

type Values = Readonly<Record<string, Value>>;

/**
 * What a form knows while someone types: the values it started from, what was typed over them, and what is wrong.
 * A field is checked when the person leaves it and again with every letter once it was wrong; all of them on save.
 */
export function useFields(
  fields: readonly Field[],
  base: Values,
  {
    onlyChanged,
    wrong = {},
  }: {
    /** The form started from what is stored: only what differs from it is checked and read, the rest is not its business. */
    onlyChanged: boolean;
    /** What is already known to be wrong. */
    wrong?: Readonly<Record<string, string>>;
  },
) {
  const { frame, labels } = useAdmin();
  const [typed, setTyped] = useState<Values>({});
  const [problems, setProblems] = useState(wrong);

  // The very check the door makes before it runs anything, so the form and the server never disagree.
  const check = (some: readonly Field[], values: Readonly<Record<string, Value | undefined>>) => {
    const { values: good, problems: found } = checkInput(some, values, { ...frame, labels }, base);
    // The door sees that it is no number; only here is it known what was typed, so only here can it say how to write it.
    for (const { key, kind } of some) if (found[key] && isFigure(kind) && typeof values[key] === 'string') found[key] = fill(labels.fieldFigure, { name: figureExample(kind, frame) });
    return { values: good, problems: found };
  };
  const problemOf = (field: Field, value: Value | undefined): string | null => check([field], { [field.key]: value }).problems[field.key] ?? null;

  const valueOf = (key: string): Value | undefined => (key in typed ? typed[key] : base[key]);
  const mark = (key: string, problem: string | null) =>
    setProblems((now) => {
      const others = Object.entries(now).filter(([other]) => other !== key);
      return Object.fromEntries(problem ? [...others, [key, problem]] : others);
    });
  // The focus goes to the first wrong field with its error already beside it, so both are read out together.
  const show = (found: Readonly<Record<string, string>>, form: HTMLElement | null) => {
    flushSync(() => setProblems(found));
    focusField(form, Object.keys(found));
  };

  /** The fields whose value is not what it was. */
  const changed = fields.filter((field) => field.key in typed && !sameValue(typed[field.key], base[field.key]));

  return {
    valueOf,
    problems,
    changed,
    /** What would be lost with the form: the typed values, or null while nothing is changed. */
    unsaved: changed.length > 0 ? typed : null,
    change(field: Field, value: Value) {
      setTyped((now) => ({ ...now, [field.key]: value }));
      if (problems[field.key]) mark(field.key, problemOf(field, value));
    },
    /** An empty field is only wrong on save: someone passing through it has not made a mistake yet. */
    leave(field: Field) {
      const value = valueOf(field.key);
      if (!isEmpty(value)) mark(field.key, problemOf(field, value));
    },
    /**
     * The values to send, or null when something is wrong; then the errors stand at their fields. With `onlyChanged` an
     * empty answer means there is nothing to send.
     */
    read(form: HTMLElement | null): Values | null {
      // What must be there and is not is asked for too, also when nobody touched it: the door would refuse without it.
      const missing = (field: Field) => field.edit?.required === true && field.kind !== 'boolean' && isEmpty(base[field.key]);
      const asked = onlyChanged ? fields.filter((field) => changed.includes(field) || missing(field)) : fields;
      const now = Object.fromEntries(asked.map((field) => [field.key, valueOf(field.key) ?? (field.kind === 'boolean' ? false : null)]));
      const { values, problems: found } = check(asked, now);
      if (Object.keys(found).length > 0) {
        show(found, form);
        return null;
      }
      // Checked values are tidied ("Oak desk " is "Oak desk"), so what looked changed may not be.
      return onlyChanged ? Object.fromEntries(Object.entries(values).filter(([key, value]) => !sameValue(value, base[key]))) : values;
    },
    /** What the host found wrong. */
    refuse: show,
    clear() {
      setTyped({});
      setProblems({});
    },
  };
}
