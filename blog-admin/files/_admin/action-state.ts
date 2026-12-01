// What each server action answers, and what its form starts from. A 'use server' file exports async functions only,
// so the shapes live here; the forms (client islands) import them as types. No server module is imported.
import type { ReactNode } from 'react';
import type { ImageRef } from '../site-types';
import type { PersonValues, PostValues } from './form-values';
import type { BodyCode } from './body-rules';
import type { FieldError } from './post-file';

/** The dashboard's own refusals; each is a label (labels.ts), so it reads in the dashboard's language. */
export type AdminCode = 'slugTaken' | 'slugInvalid' | 'fileMissing' | 'fileType' | 'fileSize' | 'altMissing' | 'nameTaken' | 'idTaken' | 'unreadable' | BodyCode;

/** A refusal shown under a field: the blog's own schema message (English, from blog-content), or a dashboard code. */
export type ShownError = FieldError | { field: string; code: AdminCode };

/** The store did not answer or refused (GitHub's 5xx or a time-out, a full disk): nothing was written. */
export type Failed = { status: 'failed' };
/** Every action but signIn answers this, and nothing else, without a valid session. */
export type SignedOut = { status: 'signed-out' };
export type Idle = { status: 'idle' };
/** Whether the owner's after-save hook (after-save.ts) ran; the save stands either way. */
export type Hook = 'ok' | 'failed';
/** When a saved post goes live: at the next build, at the first build after its date, or never while a draft. */
export type Live = 'next-build' | 'scheduled' | 'draft';

export type SignInState = Idle | { status: 'failed'; email: string } | { status: 'not-configured' };
export type SaveState =
  | Idle
  | SignedOut
  | { status: 'saved'; version: string; live: Live; publishedAt: string; hook: Hook; values: PostValues }
  | { status: 'invalid'; errors: ShownError[]; values: PostValues }
  | { status: 'conflict'; values: PostValues }
  | { status: 'failed'; values: PostValues };
export type PreviewState = Idle | SignedOut | { status: 'preview'; preview: ReactNode } | { status: 'invalid'; errors: ShownError[] };
export type UploadState = Idle | SignedOut | Failed | { status: 'uploaded'; image: ImageRef; hook: Hook } | { status: 'invalid'; errors: ShownError[] };
export type DeleteState = Idle | SignedOut | Failed | { status: 'conflict' } | { status: 'invalid'; errors: ShownError[] };
export type PersonState =
  | Idle
  | SignedOut
  | { status: 'saved' | 'removed'; hook: Hook }
  | { status: 'invalid'; errors: ShownError[]; values?: PersonValues }
  | { status: 'conflict'; values?: PersonValues }
  | { status: 'failed'; values?: PersonValues }
  | { status: 'in-use'; posts: string[] };

export const IDLE: Idle = { status: 'idle' };

/** The Markdown that shows an uploaded image in a post body; the alt text kept on one line and from closing the link. */
export function imageMarkdown(image: ImageRef): string {
  const alt = image.alt.replace(/\s+/g, ' ').trim().replace(/[\\[\]]/g, (c) => `\\${c}`);
  return `![${alt}](${image.src})`;
}
