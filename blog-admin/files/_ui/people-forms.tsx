'use client';

import { useActionState, useId, type ReactNode } from 'react';
import { IDLE, type PersonState, type ShownError } from '../_admin/action-state';
import type { PersonKind } from '../_admin/form-values';
import type { AdminLabels } from '../labels';
import { errorText, errorsFor, fill } from './fill';
import { Notice } from './notice';
import { AREA, ERROR, FIELD, FIELDSET, HINT, LABEL, LEGEND, LINK, PRIMARY, SMALL_BUTTON } from './styles';

export type PersonAction = (previous: PersonState, form: FormData) => Promise<PersonState>;
/** A row of authors.yaml or categories.yaml as the forms show it. */
export type PersonRow = { id: string; name: string; bio?: string; url?: string; description?: string };

export type PeopleFormsProps = {
  kind: PersonKind;
  rows: PersonRow[];
  /** The file's version when the page was drawn ('' while it does not exist). */
  version: string;
  save: PersonAction;
  remove: PersonAction;
  signInHref: string;
  labels: AdminLabels;
};

const FIELDS: Record<PersonKind, ('bio' | 'url' | 'description')[]> = { author: ['bio', 'url'], category: ['description'] };

function shownValue(state: PersonState, key: string, fallback: string): string {
  const values = 'values' in state && state.values ? (state.values as Record<string, string>) : null;
  return values && key in values ? values[key]! : fallback;
}

function Status({ state, signInHref, labels: l }: { state: PersonState; signInHref: string; labels: AdminLabels }) {
  let body: ReactNode = null;
  if (state.status === 'saved') body = <p className="m-0">{l.personSaved}</p>;
  else if (state.status === 'removed') body = <p className="m-0">{l.personRemoved}</p>;
  else if (state.status === 'conflict') body = <p className="m-0">{l.personConflict}</p>;
  else if (state.status === 'failed') body = <p className="m-0">{l.storeFailed}</p>;
  else if (state.status === 'in-use') body = <p className="m-0 wrap-anywhere">{fill(l.inUse, { posts: state.posts.join(', ') })}</p>;
  else if (state.status === 'signed-out') {
    body = (
      <p className="m-0">
        {l.signedOut}{' '}
        <a href={signInHref} target="_blank" rel="noopener" className={LINK}>
          {l.signInAgain}
        </a>
      </p>
    );
  }
  if (body && 'hook' in state && state.hook === 'failed') body = <>{body}<p className="m-0 mt-1">{l.hookFailed}</p></>;
  return <Notice className="m-0 mt-3">{body}</Notice>;
}

function PersonFields({ kind, row, state, isNew, labels: l }: { kind: PersonKind; row: PersonRow; state: PersonState; isNew: boolean; labels: AdminLabels }) {
  const id = useId();
  const errors: ShownError[] = state.status === 'invalid' ? state.errors : [];
  const field = (key: 'id' | 'name' | 'bio' | 'url' | 'description', label: string, hint?: string) => {
    const mine = errorsFor(errors, key);
    const describedBy = [hint ? `${id}-${key}-hint` : '', mine.length ? `${id}-${key}-error` : ''].filter(Boolean).join(' ') || undefined;
    const common = {
      id: `${id}-${key}`,
      name: key,
      defaultValue: shownValue(state, key, row[key] ?? ''),
      'aria-describedby': describedBy,
      'aria-invalid': mine.length ? true : undefined,
    };
    return (
      <div className="m-0 min-w-0">
        <label htmlFor={`${id}-${key}`} className={LABEL}>
          {label}
        </label>
        {key === 'bio' || key === 'description' ? (
          <textarea rows={2} maxLength={2000} {...common} className={AREA} />
        ) : (
          <input
            type="text"
            maxLength={key === 'url' ? 500 : key === 'name' ? 100 : 200}
            readOnly={key === 'id' && !isNew}
            required={key === 'id' || key === 'name'}
            {...common}
            className={FIELD}
          />
        )}
        {hint ? (
          <p id={`${id}-${key}-hint`} className={HINT}>
            {hint}
          </p>
        ) : null}
        {mine.length ? (
          <div id={`${id}-${key}-error`} className="m-0">
            {mine.map((error, i) => (
              <p key={i} className={ERROR}>
                {errorText(error, l)}
              </p>
            ))}
          </div>
        ) : null}
      </div>
    );
  };
  const labelOf = { bio: l.bio, url: l.url, description: l.categoryDescription };
  return (
    <div className="m-0 grid grid-cols-1 gap-4 md:grid-cols-2">
      {field('id', l.id, isNew ? l.idHint : undefined)}
      {field('name', l.name)}
      {FIELDS[kind].map((key) => (
        <div key={key} className="m-0 min-w-0 md:col-span-2">
          {field(key, labelOf[key])}
        </div>
      ))}
    </div>
  );
}

function PersonForm({ kind, row, version, save, remove, signInHref, labels: l }: Omit<PeopleFormsProps, 'rows'> & { row: PersonRow }) {
  const [saved, saveAction, saving] = useActionState(save, IDLE);
  const [removed, removeAction, removing] = useActionState(remove, IDLE);
  return (
    <li className="m-0">
      <fieldset className={FIELDSET}>
        <legend className={LEGEND}>{row.name}</legend>
        <form action={saveAction} className="m-0 mt-2">
          <input type="hidden" name="kind" value={kind} />
          <input type="hidden" name="original" value={row.id} />
          <input type="hidden" name="version" value={version} />
          <PersonFields kind={kind} row={row} state={saved} isNew={false} labels={l} />
          <div className="m-0 mt-4">
            <button type="submit" disabled={saving} className={SMALL_BUTTON}>
              {l.saveRow}
            </button>
          </div>
          <Status state={saved} signInHref={signInHref} labels={l} />
        </form>
        <form action={removeAction} className="m-0 mt-3">
          <input type="hidden" name="kind" value={kind} />
          <input type="hidden" name="id" value={row.id} />
          <input type="hidden" name="version" value={version} />
          <button type="submit" disabled={removing} className={SMALL_BUTTON}>
            {l.remove}
          </button>
          <Status state={removed} signInHref={signInHref} labels={l} />
        </form>
      </fieldset>
    </li>
  );
}

function AddForm({ kind, version, save, signInHref, labels: l }: Omit<PeopleFormsProps, 'rows' | 'remove'>) {
  const [state, formAction, pending] = useActionState(save, IDLE);
  const title = kind === 'author' ? l.addAuthor : l.addCategory;
  return (
    <form action={formAction} className="m-0 mt-6">
      <fieldset className={FIELDSET}>
        <legend className={LEGEND}>{title}</legend>
        <input type="hidden" name="kind" value={kind} />
        <input type="hidden" name="original" value="" />
        <input type="hidden" name="version" value={version} />
        <div className="m-0 mt-2">
          <PersonFields kind={kind} row={{ id: '', name: '' }} state={state} isNew labels={l} />
        </div>
        <div className="m-0 mt-4">
          <button type="submit" disabled={pending} className={PRIMARY}>
            {title}
          </button>
        </div>
        <Status state={state} signInHref={signInHref} labels={l} />
      </fieldset>
    </form>
  );
}

/**
 * The authors or the categories: one form per row (its id fixed, the rest editable, and removal, refused while a post
 * names it), then a form to add one. Client island; it works without JavaScript.
 */
export function PeopleForms(props: PeopleFormsProps) {
  const { rows, labels: l, kind } = props;
  return (
    <div className="m-0">
      {rows.length ? (
        <ul className="m-0 mt-4 grid list-none grid-cols-1 gap-4 p-0">
          {rows.map((row) => (
            <PersonForm key={row.id} {...props} row={row} />
          ))}
        </ul>
      ) : (
        <p className="m-0 mt-4 text-base text-[var(--oc-ink-body,oklch(37.1%_0_none))]">{kind === 'author' ? l.noAuthors : l.noCategories}</p>
      )}
      <AddForm {...props} />
    </div>
  );
}
