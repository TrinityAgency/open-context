'use client';

import { useRef, useState, useTransition, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { IDLE, type PreviewState } from '../_admin/action-state';
import type { AdminLabels } from '../labels';
import { errorText } from './fill';
import { Notice } from './notice';
import { AREA, ERROR, H1, HINT, LABEL, LINK, SECONDARY, SMALL_BUTTON } from './styles';

export type PreviewAction = (form: FormData) => Promise<PreviewState>;

export type BodyEditorProps = {
  /** The text area's id (its label points at it). */
  id: string;
  name: string;
  defaultValue: string;
  /** The ids of the hint and the errors under the text area. */
  describedBy?: string;
  invalid?: boolean;
  /** The save's refusals for the body, drawn under the text area. */
  errors?: ReactNode;
  /** Draws the body as the post page does (the previewPost action). */
  preview: PreviewAction;
  /** The post's title, read when the preview is drawn. */
  titleOf?: () => string;
  /** The language the preview is drawn in (`lang` on the frame's page). */
  lang: string;
  signInHref: string;
  labels: AdminLabels;
};

// The frame's page: the dashboard's own stylesheets (so the body looks as the post page draws it), the brand's theme
// from the nearest data-theme, and the drawn body. The frame is sandboxed without any allowance: nothing in it runs.
const attr = (text: string) => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const FRAME_BODY = 'm-0 box-border bg-[var(--oc-surface,#fff)] p-4 font-[family-name:var(--oc-font-body)] text-[var(--oc-ink,oklch(20.5%_0_none))]';

function frameDocument(drawn: ReactNode, title: string, lang: string, holder: HTMLElement | null): string {
  const body = renderToStaticMarkup(
    <article className="m-0 mx-auto max-w-2xl">
      {title ? <h1 className={`${H1} mb-6`}>{title}</h1> : null}
      {drawn}
    </article>,
  );
  const css = Array.from(document.styleSheets)
    .map((sheet) => {
      try {
        return Array.from(sheet.cssRules, (rule) => rule.cssText).join('\n');
      } catch {
        return '';
      }
    })
    .join('\n')
    .replace(/<\/style/gi, '<\\/style');
  const theme = holder?.closest('[data-theme]')?.getAttribute('data-theme');
  // A second wall beside the body rules: pictures, media and fonts from this site only, and nothing else loads. The
  // site's origin is written out, because a frame sandboxed without allow-same-origin has an origin of its own.
  const origin = window.location.origin;
  const csp = `default-src 'none'; img-src ${origin} data:; media-src ${origin}; font-src ${origin} data:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'`;
  return `<!doctype html><html lang="${attr(lang)}"${theme ? ` data-theme="${attr(theme)}"` : ''}><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${attr(csp)}"><style>${css}</style></head><body class="${FRAME_BODY}">${body}</body></html>`;
}

type Edit = { before: string; after: string; line?: boolean };

/**
 * The post body: a plain text area with a small toolbar (heading, bold, italic, link, list, image) that wraps the
 * selection, and a preview drawn by the blog's own compiler in a sandboxed frame (R60). Client island; without
 * JavaScript the text area and saving still work.
 */
export function BodyEditor({ id, name, defaultValue, describedBy, invalid, errors, preview, titleOf, lang, signInHref, labels }: BodyEditorProps) {
  const area = useRef<HTMLTextAreaElement>(null);
  const holder = useRef<HTMLDivElement>(null);
  // 'failed': the action did not answer, or its answer could not be drawn; the text area is untouched either way.
  const [shown, setShown] = useState<PreviewState | { status: 'failed' }>(IDLE);
  const [frame, setFrame] = useState<string | null>(null);
  const [drawing, startDrawing] = useTransition();

  function apply({ before, after, line }: Edit) {
    const text = area.current;
    if (!text) return;
    const { selectionStart: start, selectionEnd: end, value } = text;
    if (line) {
      const lineStart = value.lastIndexOf('\n', start - 1) + 1;
      text.setRangeText(before, lineStart, lineStart, 'end');
      text.setSelectionRange(start + before.length, end + before.length);
    } else {
      text.setRangeText(`${before}${value.slice(start, end)}${after}`, start, end, 'end');
      text.setSelectionRange(start + before.length, end + before.length);
    }
    text.focus();
  }

  function draw() {
    const data = new FormData();
    data.set('body', area.current?.value ?? '');
    startDrawing(async () => {
      try {
        const result = await preview(data);
        const drawn = result.status === 'preview' ? frameDocument(result.preview, titleOf?.() ?? '', lang, holder.current) : null;
        setShown(result);
        setFrame(drawn);
      } catch {
        setShown({ status: 'failed' });
        setFrame(null);
      }
    });
  }

  const tools: [string, Edit][] = [
    [labels.heading, { before: '## ', after: '', line: true }],
    [labels.bold, { before: '**', after: '**' }],
    [labels.italic, { before: '_', after: '_' }],
    [labels.link, { before: '[', after: ']()' }],
    [labels.list, { before: '- ', after: '', line: true }],
    [labels.insertImage, { before: '![', after: ']()' }],
  ];

  return (
    <div ref={holder} className="m-0 min-w-0">
      <label htmlFor={id} className={LABEL}>
        {labels.body}
      </label>
      <div role="group" aria-label={labels.formatting} className="m-0 mt-1.5 flex flex-wrap gap-1.5">
        {tools.map(([label, edit]) => (
          <button key={label} type="button" onClick={() => apply(edit)} className={SMALL_BUTTON}>
            {label}
          </button>
        ))}
      </div>
      <textarea
        ref={area}
        id={id}
        name={name}
        rows={18}
        defaultValue={defaultValue}
        aria-describedby={describedBy}
        aria-invalid={invalid ? true : undefined}
        spellCheck
        className={AREA}
      />
      <p id={`${id}-hint`} className={HINT}>
        {labels.bodyHint}
      </p>
      {errors}
      <div className="m-0 mt-3">
        <button type="button" onClick={draw} disabled={drawing} className={SECONDARY}>
          {drawing ? labels.previewing : labels.preview}
        </button>
      </div>
      <Notice className="m-0 mt-3">
        {shown.status === 'failed' ? <p className="m-0">{labels.previewFailed}</p> : null}
        {shown.status === 'signed-out' ? (
          <p className="m-0">
            {labels.signedOut}{' '}
            <a href={signInHref} target="_blank" rel="noopener" className={LINK}>
              {labels.signInAgain}
            </a>
          </p>
        ) : null}
      </Notice>
      {shown.status === 'invalid'
        ? shown.errors.map((error, i) => (
            <p key={i} className={ERROR}>
              {errorText(error, labels)}
            </p>
          ))
        : null}
      {frame !== null ? (
        <iframe
          sandbox=""
          srcDoc={frame}
          title={labels.previewFrame}
          className="m-0 mt-3 box-border block h-[32rem] w-full rounded-[calc(var(--oc-radius,0.25rem)*1.5)] border border-solid border-[var(--oc-line,oklch(92.2%_0_none))] bg-[var(--oc-surface,#fff)]"
        />
      ) : null}
    </div>
  );
}
