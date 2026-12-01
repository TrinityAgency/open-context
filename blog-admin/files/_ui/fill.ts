import type { ShownError } from '../_admin/action-state';
import type { FieldError } from '../_admin/post-file';
import type { AdminLabels } from '../labels';

/** A label with its `{name}` places filled in. */
export function fill(label: string, values: Record<string, string | number>): string {
  return label.replace(/\{(\w+)\}/g, (all, key: string) => (key in values ? String(values[key]) : all));
}

/**
 * The text of a refusal under a field: the dashboard's own in its language, the blog's schema message as it comes; a
 * body refusal starts with its line.
 */
export function errorText(error: ShownError, labels: AdminLabels): string {
  const text = 'code' in error && error.code ? labels[error.code] : (error as FieldError).message;
  const line = 'line' in error ? error.line : undefined;
  return line === undefined ? text : fill(labels.bodyError, { line, message: text });
}

/** The refusals for one field. */
export const errorsFor = (errors: readonly ShownError[], field: string) => errors.filter((e) => e.field === field);
