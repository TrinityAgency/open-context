'use client';

import { useActionState, useId, useRef, useTransition, type ReactNode } from 'react';
import { IDLE, type Hook, type Live, type SaveState, type ShownError } from '../_admin/action-state';
import type { PostValues } from '../_admin/form-values';
import type { AdminLabels } from '../labels';
import { BodyEditor, type PreviewAction } from './body-editor';
import { errorText, errorsFor, fill } from './fill';
import { Notice } from './notice';
import { AREA, CHECK, CHECK_ROW, ERROR, FIELD, FIELDSET, HINT, LABEL, LEGEND, LINK, PRIMARY } from './styles';

export type SaveAction = (previous: SaveState, form: FormData) => Promise<SaveState>;
export type Choice = { id: string; name: string };

export type PostFormProps = {
  mode: 'new' | 'edit';
  /** What the form opens with. */
  values: PostValues;
  /** The version of the post file the form was opened at ('' for a new post). */
  version: string;
  authors: Choice[];
  categories: Choice[];
  save: SaveAction;
  preview: PreviewAction;
  /** The page's language (`en` or `de`): dates in notices, and the preview's when the post sets none. */
  locale: 'en' | 'de';
  signInHref: string;
  labels: AdminLabels;
  /** A save that just happened on the way to this page (a new post, opened for editing). */
  opened?: { live: Live; publishedAt: string; hook: Hook };
  /** The state the form starts from (a proof page draws a refusal with it). */
  initial?: SaveState;
};

/** When a saved post goes live, in words. */
export function liveText(live: Live, publishedAt: string, locale: 'en' | 'de', labels: AdminLabels): string {
  if (live === 'draft') return labels.liveDraft;
  if (live === 'next-build') return labels.liveNextBuild;
  const at = /^\d{4}-\d{2}-\d{2}$/.test(publishedAt) ? `${publishedAt}T00:00:00Z` : publishedAt;
  const date = Number.isNaN(Date.parse(at)) ? publishedAt : new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(at));
  return fill(labels.liveScheduled, { date });
}

/**
 * The post form: every front-matter key, the body with its toolbar and preview, saved by the save action at the
 * version it was opened at. Client island; it works without JavaScript. With JavaScript it submits without resetting
 * itself, so a refusal, a conflict or an ended session leaves every typed word in place.
 */
export function PostForm(props: PostFormProps) {
  const { mode, authors, categories, save, preview, locale, signInHref, labels: l, opened, initial = IDLE } = props;
  const [state, formAction, pending] = useActionState(save, initial);
  const [, startSaving] = useTransition();
  const form = useRef<HTMLFormElement>(null);
  const id = useId();
  const values = 'values' in state ? state.values : props.values;
  const version = state.status === 'saved' ? state.version : props.version;
  const errors: ShownError[] = state.status === 'invalid' ? state.errors : [];

  const errorId = (field: string) => `${id}-${field}-error`;
  const describedBy = (field: string, hint = false) =>
    [hint ? `${id}-${field}-hint` : '', errorsFor(errors, field).length ? errorId(field) : ''].filter(Boolean).join(' ') || undefined;
  const invalid = (field: string) => (errorsFor(errors, field).length ? true : undefined);
  const errorLines = (field: string): ReactNode => {
    const mine = errorsFor(errors, field);
    return mine.length ? (
      <div id={errorId(field)} className="m-0">
        {mine.map((error, i) => (
          <p key={i} className={ERROR}>
            {errorText(error, l)}
          </p>
        ))}
      </div>
    ) : null;
  };
  const text = (field: keyof PostValues, label: string, options: { hint?: string; type?: string; readOnly?: boolean; required?: boolean; maxLength?: number } = {}) => (
    <div className="m-0">
      <label htmlFor={`${id}-${field}`} className={LABEL}>
        {label}
      </label>
      <input
        id={`${id}-${field}`}
        name={field}
        type={options.type ?? 'text'}
        defaultValue={String(values[field])}
        readOnly={options.readOnly}
        required={options.required}
        maxLength={options.maxLength}
        aria-describedby={describedBy(field, Boolean(options.hint))}
        aria-invalid={invalid(field)}
        className={FIELD}
      />
      {options.hint ? (
        <p id={`${id}-${field}-hint`} className={HINT}>
          {options.hint}
        </p>
      ) : null}
      {errorLines(field)}
    </div>
  );
  // Refusals no field shows (a file the blog cannot read), drawn with the notice.
  const shownFields = ['slug', 'title', 'description', 'publishedAt', 'updatedAt', 'authorIds', 'category', 'tags', 'image', 'draft', 'lang', 'source', 'body'];
  const loose = errors.filter((e) => !shownFields.includes(e.field));

  const notice =
    state.status === 'saved' ? (
      <p className="m-0">
        {l.saved} {liveText(state.live, state.publishedAt, locale, l)} {state.hook === 'failed' ? l.hookFailed : null}
      </p>
    ) : state.status === 'idle' && opened ? (
      <p className="m-0">
        {l.saved} {liveText(opened.live, opened.publishedAt, locale, l)} {opened.hook === 'failed' ? l.hookFailed : null}
      </p>
    ) : state.status === 'invalid' ? (
      <>
        <p className="m-0">{l.invalid}</p>
        {loose.map((error, i) => (
          <p key={i} className="m-0 mt-1 font-semibold">
            {errorText(error, l)}
          </p>
        ))}
      </>
    ) : state.status === 'conflict' ? (
      <p className="m-0">{l.conflict}</p>
    ) : state.status === 'failed' ? (
      <p className="m-0">{l.storeFailed}</p>
    ) : state.status === 'signed-out' ? (
      <p className="m-0">
        {l.signedOut}{' '}
        <a href={signInHref} target="_blank" rel="noopener" className={LINK}>
          {l.signInAgain}
        </a>
      </p>
    ) : null;

  return (
    <form
      ref={form}
      action={formAction}
      onSubmit={(event) => {
        // Saved through a transition, not the form's own action: React would reset the form after it, and a refused
        // save must leave the text as typed. Without JavaScript the form posts to the action itself.
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        startSaving(() => formAction(data));
      }}
      className="m-0 min-w-0"
    >
      <input type="hidden" name="mode" value={mode} />
      <input type="hidden" name="version" value={version} />
      <Notice>{notice}</Notice>
      <div className="m-0 mt-6 grid grid-cols-1 gap-6">
        {text('slug', l.slug, { hint: l.slugHint, readOnly: mode === 'edit', required: true, maxLength: 200 })}
        {text('title', l.title, { required: true, maxLength: 200 })}
        <div className="m-0">
          <label htmlFor={`${id}-description`} className={LABEL}>
            {l.description}
          </label>
          <textarea
            id={`${id}-description`}
            name="description"
            rows={3}
            required
            maxLength={500}
            defaultValue={values.description}
            aria-describedby={describedBy('description')}
            aria-invalid={invalid('description')}
            className={AREA}
          />
          {errorLines('description')}
        </div>
        <div className="m-0 grid grid-cols-1 gap-6 md:grid-cols-2">
          {text('publishedAt', l.publishedAt, { hint: l.dateHint, required: true, maxLength: 40 })}
          {text('updatedAt', l.updatedAt, { maxLength: 40 })}
        </div>
        <fieldset className={FIELDSET} aria-describedby={describedBy('authorIds')}>
          <legend className={LEGEND}>{l.authors}</legend>
          <ul className="m-0 mt-2 grid list-none grid-cols-1 gap-2 p-0 sm:grid-cols-2">
            {authors.map((author) => (
              <li key={author.id} className="m-0">
                <label className={CHECK_ROW}>
                  <input type="checkbox" name="authorIds" value={author.id} defaultChecked={values.authorIds.includes(author.id)} className={CHECK} />
                  <span className="m-0 min-w-0 wrap-anywhere">{author.name}</span>
                </label>
              </li>
            ))}
          </ul>
          {errorLines('authorIds')}
        </fieldset>
        <div className="m-0">
          <label htmlFor={`${id}-category`} className={LABEL}>
            {l.category}
          </label>
          <select
            id={`${id}-category`}
            name="category"
            required
            defaultValue={values.category}
            aria-describedby={describedBy('category')}
            aria-invalid={invalid('category')}
            className={FIELD}
          >
            <option value="">{l.chooseCategory}</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
          {errorLines('category')}
        </div>
        {text('tags', l.tags, { hint: l.tagsHint, maxLength: 1000 })}
        <label className={CHECK_ROW}>
          <input type="checkbox" name="draft" value="true" defaultChecked={values.draft} className={CHECK} />
          <span className="m-0">{l.draftField}</span>
        </label>
        <fieldset className={FIELDSET} aria-describedby={describedBy('image')}>
          <legend className={LEGEND}>{l.image}</legend>
          <div className="m-0 mt-2 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {text('imageSrc', l.imageSrc, { maxLength: 500 })}
            {text('imageAlt', l.imageAlt, { maxLength: 500 })}
            {text('imageWidth', l.imageWidth, { maxLength: 6 })}
            {text('imageHeight', l.imageHeight, { maxLength: 6 })}
          </div>
          {errorLines('image')}
        </fieldset>
        <details id={`${id}-more`} open={Boolean(values.lang || values.sourceName || values.sourceUrl || errorsFor(errors, 'lang').length || errorsFor(errors, 'source').length) || undefined} className="m-0">
          <summary className="m-0 w-fit cursor-pointer rounded-[var(--oc-radius,0.25rem)] text-sm font-medium text-[var(--oc-ink,oklch(20.5%_0_none))] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--oc-focus,oklch(20.5%_0_none))]">
            {l.more}
          </summary>
          <div className="m-0 mt-4 grid grid-cols-1 gap-6">
            {text('lang', l.lang, { hint: l.langHint, maxLength: 35 })}
            <fieldset className={FIELDSET} aria-describedby={describedBy('source')}>
              <legend className={LEGEND}>{l.source}</legend>
              <div className="m-0 mt-2 grid grid-cols-1 gap-4">
                {text('sourceName', l.sourceName, { maxLength: 120 })}
                {text('sourceUrl', l.sourceUrl, { type: 'url', maxLength: 500 })}
                <label className={CHECK_ROW}>
                  <input type="checkbox" name="sourceCanonical" value="true" defaultChecked={values.sourceCanonical} className={CHECK} />
                  <span className="m-0">{l.sourceCanonical}</span>
                </label>
              </div>
              {errorLines('source')}
            </fieldset>
          </div>
        </details>
        <BodyEditor
          id={`${id}-body`}
          name="body"
          defaultValue={values.body}
          describedBy={[`${id}-body-hint`, errorsFor(errors, 'body').length ? errorId('body') : ''].filter(Boolean).join(' ')}
          invalid={Boolean(invalid('body'))}
          errors={errorLines('body')}
          preview={preview}
          titleOf={() => (form.current?.elements.namedItem('title') as HTMLInputElement | null)?.value ?? ''}
          lang={values.lang || locale}
          signInHref={signInHref}
          labels={l}
        />
        <div className="m-0">
          <button type="submit" disabled={pending} className={PRIMARY}>
            {pending ? l.saving : l.save}
          </button>
        </div>
      </div>
    </form>
  );
}
