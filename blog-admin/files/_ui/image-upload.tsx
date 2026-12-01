'use client';

import { Component, useActionState, useId, useState, type ReactNode } from 'react';
import { IDLE, imageMarkdown, type UploadState } from '../_admin/action-state';
import type { AdminLabels } from '../labels';
import { errorText, errorsFor } from './fill';
import { Notice } from './notice';
import { ERROR, FIELD, H2, LABEL, LINK, PRIMARY, SECONDARY, TEXT } from './styles';

export type UploadAction = (previous: UploadState, form: FormData) => Promise<UploadState>;

export type ImageUploadProps = {
  /** The post the picture belongs to: it is stored under the blog's image folder for that post. */
  slug: string;
  upload: UploadAction;
  /** The largest file sent (5 MB): a larger one is refused before it is sent. */
  maxBytes: number;
  signInHref: string;
  labels: AdminLabels;
  /** The state the form starts from (a proof page draws a result with it). */
  initial?: UploadState;
};

// A request the server refuses before the action runs (larger than Next's server-action body limit) fails the action
// itself: this boundary keeps that to the upload box, so the rest of the page, and the post's text, stay.
class UploadBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function UploadForm({ slug, upload, maxBytes, signInHref, labels: l, initial = IDLE }: ImageUploadProps) {
  const [state, formAction, pending] = useActionState(upload, initial);
  const [tooLarge, setTooLarge] = useState(false);
  const id = useId();
  const errors = state.status === 'invalid' ? state.errors : [];
  const fileErrors = tooLarge ? [{ field: 'file', code: 'fileSize' as const }] : errorsFor(errors, 'file');
  const altErrors = errorsFor(errors, 'alt');
  const other = errors.filter((e) => e.field !== 'file' && e.field !== 'alt');

  return (
    <form
      action={formAction}
      onSubmit={(event) => {
        const input = event.currentTarget.elements.namedItem('file') as HTMLInputElement | null;
        const file = input?.files?.[0];
        const over = Boolean(file && file.size > maxBytes);
        setTooLarge(over);
        if (over) event.preventDefault();
      }}
      className="m-0 mt-4"
    >
      <input type="hidden" name="slug" value={slug} />
      <div className="m-0 grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="m-0 min-w-0">
          <label htmlFor={`${id}-file`} className={LABEL}>
            {l.file}
          </label>
          <input
            id={`${id}-file`}
            name="file"
            type="file"
            accept="image/png,image/jpeg,image/webp,image/avif"
            aria-describedby={fileErrors.length ? `${id}-file-error` : undefined}
            aria-invalid={fileErrors.length ? true : undefined}
            className={FIELD}
          />
          {fileErrors.length ? (
            <div id={`${id}-file-error`} className="m-0">
              {fileErrors.map((error, i) => (
                <p key={i} className={ERROR}>
                  {errorText(error, l)}
                </p>
              ))}
            </div>
          ) : null}
        </div>
        <div className="m-0 min-w-0">
          <label htmlFor={`${id}-alt`} className={LABEL}>
            {l.alt}
          </label>
          <input
            id={`${id}-alt`}
            name="alt"
            type="text"
            required
            maxLength={300}
            aria-describedby={altErrors.length ? `${id}-alt-error` : undefined}
            aria-invalid={altErrors.length ? true : undefined}
            className={FIELD}
          />
          {altErrors.length ? (
            <div id={`${id}-alt-error`} className="m-0">
              {altErrors.map((error, i) => (
                <p key={i} className={ERROR}>
                  {errorText(error, l)}
                </p>
              ))}
            </div>
          ) : null}
        </div>
      </div>
      {other.map((error, i) => (
        <p key={i} className={ERROR}>
          {errorText(error, l)}
        </p>
      ))}
      <div className="m-0 mt-4">
        <button type="submit" disabled={pending} className={SECONDARY}>
          {pending ? l.uploading : l.upload}
        </button>
      </div>
      <Notice className="m-0 mt-4">
        {state.status === 'uploaded' ? (
          <>
            <label htmlFor={`${id}-markdown`} className="m-0 block">
              {l.uploaded}
            </label>
            <input
              id={`${id}-markdown`}
              type="text"
              readOnly
              value={imageMarkdown(state.image)}
              onFocus={(event) => event.currentTarget.select()}
              className={FIELD}
            />
            {state.hook === 'failed' ? <p className="m-0 mt-2">{l.hookFailed}</p> : null}
          </>
        ) : state.status === 'failed' ? (
          <p className="m-0">{l.storeFailed}</p>
        ) : state.status === 'signed-out' ? (
          <p className="m-0">
            {l.signedOut}{' '}
            <a href={signInHref} target="_blank" rel="noopener" className={LINK}>
              {l.signInAgain}
            </a>
          </p>
        ) : null}
      </Notice>
    </form>
  );
}

/**
 * Pictures for a post: a PNG, JPEG, WebP or AVIF of up to 5 MB with its alt text, stored under the post's image
 * folder; the answer gives the Markdown to paste into the text. Client island.
 */
export function ImageUpload(props: ImageUploadProps) {
  const [attempt, setAttempt] = useState(0);
  const id = useId();
  const { labels: l } = props;
  return (
    <section aria-labelledby={`${id}-title`} className="m-0">
      <h2 id={`${id}-title`} className={H2}>
        {l.pictures}
      </h2>
      <p className={`${TEXT} mt-2`}>{l.picturesIntro}</p>
      <UploadBoundary
        key={attempt}
        fallback={
          <div className="m-0 mt-4">
            <Notice>
              <p className="m-0">{l.uploadRefused}</p>
            </Notice>
            <button type="button" onClick={() => setAttempt((n) => n + 1)} className={`${PRIMARY} mt-4`}>
              {l.tryAgain}
            </button>
          </div>
        }
      >
        <UploadForm {...props} />
      </UploadBoundary>
    </section>
  );
}
