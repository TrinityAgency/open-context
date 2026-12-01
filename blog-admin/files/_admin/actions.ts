'use server';

// The dashboard's server actions. Every one but signIn asks for the signed-in editor first, before it reads any input
// or touches the store, and without a valid session answers { status: 'signed-out' } and does nothing else: an action
// can be called directly (a POST naming its id), so a page's check never stands in for an action's. Next's own origin
// check on server actions stays on. Every write goes through the store (store-for.ts), and every file is built by the
// blog's own schema and compiler first (post-file.ts).
import { createElement } from 'react';
import { revalidatePath } from 'next/cache';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { BlogContentError } from '../_parts/blog-content/front-matter';
import { compileMdx, runMdx } from '../_parts/blog-content/mdx';
import { mdxComponents } from '../_parts/blog-content/mdx-components';
import { ADMIN } from '../content';
import type { DeleteState, Hook, PersonState, PreviewState, SaveState, ShownError, SignedOut, SignInState, UploadState } from './action-state';
import { afterSave, type SavedChange } from './after-save';
import { BodyRefusal, remarkBodyRules } from './body-rules';
import { knownIds, liveOf, loadPeople, peopleFileOf, peoplePath, postsNaming } from './blog-files';
import { normalizeEmail, readConfig, secureCookies, type AdminConfig } from './config';
import { fieldText, inputOf, readPersonValues, readPostValues, type PersonKind, type PersonValues } from './form-values';
import { currentEditor, renewSession, requestAddress } from './guard';
import { MAX_IMAGE_BYTES, imageName, sniffImage } from './images';
import { verifyPassword } from './password';
import { buildPeopleFile, buildPostFile, fileBody, postPath, slugError } from './post-file';
import { COOKIE, cookieOptions, sessionCookie } from './session';
import { storeFor } from './store-for';
import { createSignInThrottle } from './throttle';

const SIGNED_OUT: SignedOut = { status: 'signed-out' };
// Failed sign-ins in this server process (5 per email and 20 per address in 15 minutes, R59).
const throttle = createSignInThrottle();
// An email longer than any real one is cut, so a flood of long ones cannot grow the throttle's memory.
const EMAIL_MAX = 254;

// The configuration after the guard has passed (the guard returns null for an incomplete one).
function configured(): Extract<AdminConfig, { ok: true }> {
  const config = readConfig();
  if (!config.ok) throw new Error('blog-admin: the configuration changed during the request');
  return config;
}

// The owner's hook after a save; its failure is reported, the save stands. Every page of the dashboard is drawn
// again with the new files (the next save on any of them names the new version).
async function hooked(change: SavedChange): Promise<Hook> {
  revalidatePath(ADMIN.base, 'layout');
  try {
    await afterSave(change);
    return 'ok';
  } catch {
    return 'failed';
  }
}

// What a store threw (GitHub's 5xx or a time-out, a full disk), for the server's log: a status and a path, never the
// token. The action then answers `failed`: nothing was written, and the form keeps what was typed.
function logged(error: unknown): void {
  console.error(`blog-admin: ${error instanceof Error ? error.message : String(error)}`);
}

// A store call whose failure is an answer, not an exception.
async function attempt<T>(work: () => Promise<T>): Promise<{ ok: true; value: T } | { ok: false }> {
  try {
    return { ok: true, value: await work() };
  } catch (error) {
    logged(error);
    return { ok: false };
  }
}

// A file the blog cannot read (authors.yaml, categories.yaml) as a form error; null for a store that failed.
function unreadable(error: unknown, field: string): ShownError[] | null {
  if (error instanceof BlogContentError) return [{ field, message: error.message }];
  logged(error);
  return null;
}

/** Signs an editor in: the throttle, then the password; on success the session cookie and the dashboard. */
export async function signIn(previous: SignInState, form: FormData): Promise<SignInState> {
  const config = readConfig();
  if (!config.ok) return { status: 'not-configured' };
  const email = normalizeEmail(fieldText(form, 'email')).slice(0, EMAIL_MAX);
  const password = fieldText(form, 'password');
  const address = await requestAddress();
  // A block answers at once, for unknown emails too (they are counted as well), so it tells nothing about which exist.
  if (throttle.blocked(email, address, Date.now())) return { status: 'failed', email };
  const hash = config.users.get(email);
  if (!(await verifyPassword(password, hash)) || hash === undefined) {
    throttle.fail(email, address, Date.now());
    return { status: 'failed', email };
  }
  throttle.succeed(email);
  (await cookies()).set(COOKIE.name, sessionCookie(email, config.secret, Date.now(), hash), cookieOptions(secureCookies()));
  redirect(ADMIN.base);
}

/** Signs the editor out: the cookie is deleted, and the sign-in page opens. */
export async function signOut(): Promise<SignedOut> {
  const editor = await currentEditor();
  if (!editor) return SIGNED_OUT;
  (await cookies()).delete({ name: COOKIE.name, path: COOKIE.path });
  redirect(`${ADMIN.base}/sign-in`);
}

/**
 * Saves a post: built by the blog's own schema and compiler, then written at the version the form was opened at. A new
 * post opens for editing once saved; an edit stays on its page with the file's new version.
 */
export async function savePost(previous: SaveState, form: FormData): Promise<SaveState> {
  const editor = await currentEditor();
  if (!editor) return SIGNED_OUT;
  await renewSession();
  const values = readPostValues(form);
  const editing = fieldText(form, 'mode') === 'edit';
  const store = storeFor(configured());
  let known;
  try {
    known = await knownIds(store);
  } catch (error) {
    const errors = unreadable(error, 'front matter');
    return errors ? { status: 'invalid', errors, values } : { status: 'failed', values };
  }
  const built = await buildPostFile(inputOf(values), known);
  if (!built.ok) return { status: 'invalid', errors: built.errors, values };
  const attempted = await attempt(() => store.write(built.path, built.text, editing ? fieldText(form, 'version') : null, `save ${built.path}`));
  if (!attempted.ok) return { status: 'failed', values };
  const written = attempted.value;
  if (!written.ok) {
    // A new post whose slug another post holds; an edit whose file changed since it was opened.
    return editing ? { status: 'conflict', values } : { status: 'invalid', errors: [{ field: 'slug', code: 'slugTaken' }], values };
  }
  const hook = await hooked({ kind: 'post', path: built.path });
  const input = inputOf(values);
  if (!editing) redirect(`${ADMIN.base}/posts/${input.slug}?saved=1${hook === 'failed' ? '&hook=failed' : ''}`);
  return { status: 'saved', version: written.version, live: liveOf(input, Date.now()), publishedAt: input.publishedAt, hook, values };
}

/**
 * The body drawn as the post page draws it (R60): compiled by the blog's own compiler, run on the server with the
 * blog's MDX components. The browser gets the drawn elements only, and shows them in a sandboxed frame.
 */
export async function previewPost(form: FormData): Promise<PreviewState> {
  const editor = await currentEditor();
  if (!editor) return SIGNED_OUT;
  await renewSession();
  try {
    // bodyLine 1: a refusal's line is the body's own, as the editor's text area counts. The dashboard's own rules run
    // after the blog's, so nothing in the body is code by the time it runs (body-rules.ts).
    const { code } = await compileMdx(fileBody(fieldText(form, 'body')), 'preview.mdx', 1, { remarkPlugins: [[remarkBodyRules, { file: 'preview.mdx' }]] });
    const Content = await runMdx(code);
    return { status: 'preview', preview: createElement(Content, { components: mdxComponents() }) };
  } catch (error) {
    if (!(error instanceof BlogContentError)) throw error;
    const at = `${error.file}${error.line === undefined ? '' : `:${error.line}`}: `;
    const message = error.message.startsWith(at) ? error.message.slice(at.length) : error.message;
    const code = error instanceof BodyRefusal ? { code: error.code } : {};
    return { status: 'invalid', errors: [{ field: 'body', message, ...(error.line === undefined ? {} : { line: error.line }), ...code }] };
  }
}

/**
 * Stores an image for a post under the blog's image folder: one of the four types by its bytes (never its name), at
 * most 5 MB, with alt text. A name already taken gets a number (`name-2.png`): an upload never replaces an image.
 */
export async function uploadImage(previous: UploadState, form: FormData): Promise<UploadState> {
  const editor = await currentEditor();
  if (!editor) return SIGNED_OUT;
  await renewSession();
  const slug = fieldText(form, 'slug');
  const alt = fieldText(form, 'alt').trim();
  const file = form.get('file');
  const errors: ShownError[] = [];
  if (slugError(slug)) errors.push({ field: 'slug', code: 'slugInvalid' });
  if (!alt) errors.push({ field: 'alt', code: 'altMissing' });
  if (typeof file === 'string' || file === null || file.size === 0) errors.push({ field: 'file', code: 'fileMissing' });
  else if (file.size > MAX_IMAGE_BYTES) errors.push({ field: 'file', code: 'fileSize' });
  if (errors.length || typeof file === 'string' || file === null) return { status: 'invalid', errors };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const image = sniffImage(bytes);
  if (!image) return { status: 'invalid', errors: [{ field: 'file', code: 'fileType' }] };
  const name = imageName(file.name, image.type);
  const store = storeFor(configured());
  for (let n = 1; n <= 50; n += 1) {
    const taken = n === 1 ? name : name.replace(/(\.[a-z]+)$/, `-${n}$1`);
    const path = `${ADMIN.imageDir}/${slug}/${taken}`;
    const attempted = await attempt(() => store.writeBinary(path, bytes, `upload ${path}`));
    if (!attempted.ok) return { status: 'failed' };
    if (attempted.value.ok) {
      const hook = await hooked({ kind: 'image', path });
      return { status: 'uploaded', image: { src: `${ADMIN.imageBase}/${slug}/${taken}`, alt, width: image.width, height: image.height }, hook };
    }
  }
  return { status: 'invalid', errors: [{ field: 'file', code: 'nameTaken' }] };
}

/** Deletes a post at the version its confirmation page showed, then opens the list. Its images stay. */
export async function deletePost(previous: DeleteState, form: FormData): Promise<DeleteState> {
  const editor = await currentEditor();
  if (!editor) return SIGNED_OUT;
  await renewSession();
  const slug = fieldText(form, 'slug');
  if (slugError(slug)) return { status: 'invalid', errors: [{ field: 'slug', code: 'slugInvalid' }] };
  const path = postPath(slug);
  const removed = await attempt(() => storeFor(configured()).remove(path, fieldText(form, 'version'), `delete ${path}`));
  if (!removed.ok) return { status: 'failed' };
  if (!removed.value.ok) return { status: 'conflict' };
  await hooked({ kind: 'delete', path });
  redirect(`${ADMIN.base}?deleted=1`);
}

function personKind(form: FormData): PersonKind | null {
  const kind = fieldText(form, 'kind');
  return kind === 'author' || kind === 'category' ? kind : null;
}

// A person's row as the file keeps it: the form's fields over the row it edits (keys the form does not show, such as
// an author's image, stay), an optional field left empty dropped.
function rowOf(values: PersonValues, current: Record<string, unknown> | undefined): Record<string, unknown> {
  const row: Record<string, unknown> = { ...current };
  for (const [key, value] of Object.entries(values)) {
    if (key === 'id' || key === 'name' || value.trim() !== '') row[key] = key === 'id' ? value.trim() : value;
    else delete row[key];
  }
  return row;
}

/**
 * Adds or edits an author or a category in authors.yaml or categories.yaml, at the version the page showed. An id is
 * fixed once it exists (posts name it); a new one must be free.
 */
export async function savePerson(previous: PersonState, form: FormData): Promise<PersonState> {
  const editor = await currentEditor();
  if (!editor) return SIGNED_OUT;
  await renewSession();
  const kind = personKind(form);
  if (!kind) return { status: 'invalid', errors: [{ field: 'kind', code: 'unreadable' }] };
  const values = readPersonValues(form, kind);
  const original = fieldText(form, 'original');
  const file = peopleFileOf(kind);
  const store = storeFor(configured());
  let current;
  try {
    current = await loadPeople(store, file);
  } catch (error) {
    const errors = unreadable(error, file);
    return errors ? { status: 'invalid', errors, values } : { status: 'failed', values };
  }
  if ((current.version ?? '') !== fieldText(form, 'version')) return { status: 'conflict', values };
  const rows = current.rows.map((row) => ({ ...row }) as Record<string, unknown>);
  const at = original ? rows.findIndex((row) => row.id === original) : rows.length;
  if (at < 0) return { status: 'conflict', values };
  if (!original && rows.some((row) => row.id === values.id.trim())) {
    return { status: 'invalid', errors: [{ field: 'id', code: 'idTaken' }], values };
  }
  rows[at] = rowOf(original ? { ...values, id: original } : values, rows[at]);
  const built = buildPeopleFile(file, rows);
  if (!built.ok) {
    // Only this row's problems are the form's (`<row>.<key>` names the row).
    const mine = built.errors.filter((e) => e.field.startsWith(`${at}.`)).map((e) => ({ ...e, field: e.field.slice(`${at}.`.length) }));
    return { status: 'invalid', errors: mine.length ? mine : built.errors, values };
  }
  const written = await attempt(() => store.write(peoplePath(file), built.text, current.version, `save ${peoplePath(file)}`));
  if (!written.ok) return { status: 'failed', values };
  if (!written.value.ok) return { status: 'conflict', values };
  return { status: 'saved', hook: await hooked({ kind: file, path: peoplePath(file) }) };
}

/** Removes an author or a category, refused while any post (drafts and scheduled ones too) names it. */
export async function removePerson(previous: PersonState, form: FormData): Promise<PersonState> {
  const editor = await currentEditor();
  if (!editor) return SIGNED_OUT;
  await renewSession();
  const kind = personKind(form);
  if (!kind) return { status: 'invalid', errors: [{ field: 'kind', code: 'unreadable' }] };
  const id = fieldText(form, 'id');
  const file = peopleFileOf(kind);
  const store = storeFor(configured());
  let current;
  try {
    current = await loadPeople(store, file);
  } catch (error) {
    const errors = unreadable(error, file);
    return errors ? { status: 'invalid', errors } : { status: 'failed' };
  }
  if ((current.version ?? '') !== fieldText(form, 'version') || !current.rows.some((row) => row.id === id)) return { status: 'conflict' };
  const naming = await attempt(() => postsNaming(store, kind, id));
  if (!naming.ok) return { status: 'failed' };
  const posts = naming.value;
  if (posts.length) return { status: 'in-use', posts };
  const built = buildPeopleFile(file, current.rows.filter((row) => row.id !== id));
  if (!built.ok) return { status: 'invalid', errors: built.errors };
  const written = await attempt(() => store.write(peoplePath(file), built.text, current.version, `save ${peoplePath(file)}`));
  if (!written.ok) return { status: 'failed' };
  if (!written.value.ok) return { status: 'conflict' };
  return { status: 'removed', hook: await hooked({ kind: file, path: peoplePath(file) }) };
}
