import { z } from 'zod';
import type { PhoneMode } from './form-config';

/** A form sent sooner than this after the page was rendered is treated as a bot. */
export const MIN_FILL_MS = 3000;

export type ContactField = 'name' | 'email' | 'message' | 'phone';
export type ContactError = 'required' | 'invalid' | 'tooLong';
/** `phone` only when the form has a phone field (`form-config.ts`) and the visitor filled it in. */
export type ContactMessage = { name: string; email: string; message: string; phone?: string };
/**
 * What an answer hands back for the form to show again: the values as typed (never the honeypot), and the submitted
 * `startedAt`, so a resubmit counts from the first render, not from the page the server sent back without JavaScript.
 */
export type ContactKept = { values: Partial<Record<ContactField, string>>; startedAt: string };
export type ContactResult =
  | { status: 'idle' }
  | ({ status: 'invalid'; errors: Partial<Record<ContactField, ContactError>> } & ContactKept)
  | { status: 'sent' }
  | ({ status: 'failed' } & ContactKept);

// A line break in a single-line field could become a header wherever the message is mailed on.
const noLineBreak = (value: string) => !/[\r\n]/.test(value);

/** The three fields, trimmed: a name of 1–100 characters, an email of at most 254, a message of 1–5000. */
export const contactSchema = z.object({
  name: z.string().trim().min(1).max(100).refine(noLineBreak),
  email: z.string().trim().min(1).max(254).email().refine(noLineBreak),
  message: z.string().trim().min(1).max(5000),
});

const FIELDS: ContactField[] = ['name', 'email', 'message'];

/** A phone number, loosely: an optional leading `+`, then digits, spaces and `( ) - /`. */
const PHONE = /^\+?[0-9 ()/-]{6,32}$/;
const MAX_PHONE = 32;

/** What is wrong with a trimmed, non-empty phone number, or null: at most 32 characters, one line, 6 digits or more. */
function phoneError(phone: string): ContactError | null {
  if (phone.length > MAX_PHONE) return 'tooLong';
  if (!noLineBreak(phone) || !PHONE.test(phone) || phone.replace(/\D/g, '').length < 6) return 'invalid';
  return null;
}

const text = (form: FormData, key: string) => {
  const value = form.get(key);
  return typeof value === 'string' ? value : '';
};

const errorOf = (issue: z.ZodIssue): ContactError =>
  issue.code === 'too_small' ? 'required' : issue.code === 'too_big' ? 'tooLong' : 'invalid';

/**
 * Checks a submitted contact form and hands a valid message to `deliver`.
 *
 * - The spam traps answer `sent` without delivering, so a bot learns nothing: a filled honeypot (`website`), or a
 *   `startedAt` that is missing, not a number, or less than `MIN_FILL_MS` before `now`.
 * - An invalid field answers `invalid` with the first error per field and the values as typed (never the honeypot).
 * - A `deliver` that throws answers `failed`, with the values as typed, so the visitor keeps the message.
 * - `invalid` and `failed` also carry the submitted `startedAt` (see `ContactKept`).
 * - `phone` (from `form-config.ts`): `off` (the default) ignores a posted phone; `optional` checks it when it is
 *   filled in and delivers it trimmed; `required` also refuses an empty one.
 */
export async function handleContact(
  form: FormData,
  deps: { now: number; deliver: (message: ContactMessage) => Promise<void>; phone?: PhoneMode },
): Promise<ContactResult> {
  if (text(form, 'website') !== '') return { status: 'sent' };
  const startedAt = text(form, 'startedAt');
  if (!/^\d+$/.test(startedAt) || deps.now - Number(startedAt) < MIN_FILL_MS) return { status: 'sent' };

  const mode = deps.phone ?? 'off';
  const fields = { name: text(form, 'name'), email: text(form, 'email'), message: text(form, 'message') };
  const values: Partial<Record<ContactField, string>> = mode === 'off' ? fields : { ...fields, phone: text(form, 'phone') };
  const errors: Partial<Record<ContactField, ContactError>> = {};
  const parsed = contactSchema.safeParse(fields);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const field = FIELDS.find((f) => f === issue.path[0]);
      if (field && !errors[field]) errors[field] = errorOf(issue);
    }
  }
  const phone = mode === 'off' ? '' : (values.phone ?? '').trim();
  if (phone === '' && mode === 'required') errors.phone = 'required';
  const phoneProblem = phone === '' ? null : phoneError(phone);
  if (phoneProblem) errors.phone = phoneProblem;
  if (!parsed.success || Object.keys(errors).length > 0) {
    return { status: 'invalid', errors, values, startedAt };
  }

  try {
    await deps.deliver(phone === '' ? parsed.data : { ...parsed.data, phone });
  } catch (error) {
    console.error('contact form: the message could not be delivered', error);
    return { status: 'failed', values, startedAt };
  }
  return { status: 'sent' };
}
