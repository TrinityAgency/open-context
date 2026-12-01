// The GitHub store: one commit per save on a branch, through GitHub's contents API and a fine-grained token (for a
// host that builds on push). A version is the file's blob sha; GitHub refuses a write or a removal whose sha is no
// longer the file's (409, or 422 naming the sha), which this store reports as a conflict.
//
// Commit messages are `blog: <verb> <path>` (create, update, delete, upload) and never name the editor: the message a
// caller passes is not used. The token travels in the Authorization header only; no error this store throws holds it.
// This file alone in the dashboard talks to another host, and only to the GitHub API.
import { relative, sep } from 'node:path';
import { inside } from './inside';
import { CONFLICT, type ContentStore, type WriteResult } from './store';

export type GithubStoreOptions = { repo: string; branch: string; token: string; allowed: string[]; apiBase?: string; timeoutMs?: number };

// A stand-in root: inside() checks a path against the blog's folders there; nothing is read from it.
const ROOT = '/repository';

type Json = Record<string, unknown>;
const object = (value: unknown): Json | null => (value && typeof value === 'object' && !Array.isArray(value) ? (value as Json) : null);
const encodePath = (path: string) => path.split('/').map(encodeURIComponent).join('/');

// A request GitHub has not answered after timeoutMs (30 s) is given up, so a save never hangs the editor's page.
export function createGithubStore({ repo, branch, token, allowed, apiBase = 'https://api.github.com', timeoutMs = 30_000 }: GithubStoreOptions): ContentStore {
  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'open-context-blog-admin',
  };
  // The path as the repository names it, after inside() has refused anything outside the blog's folders.
  const checked = (path: string) => relative(ROOT, inside(ROOT, path, allowed)).split(sep).join('/');
  const failed = (status: number, path: string) => new Error(`github store: ${status} ${path}`);

  async function call(method: 'GET' | 'PUT' | 'DELETE', path: string, body?: Json): Promise<{ status: number; data: unknown }> {
    const query = method === 'GET' ? `?ref=${encodeURIComponent(branch)}` : '';
    let response: Response;
    try {
      response = await fetch(`${apiBase}/repos/${encodePath(repo)}/contents/${encodePath(path)}${query}`, {
        method,
        headers: body ? { ...headers, 'Content-Type': 'application/json' } : headers,
        body: body ? JSON.stringify(body) : undefined,
        cache: 'no-store',
        redirect: 'manual',
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch {
      throw new Error(`github store: no answer for ${path}`);
    }
    let data: unknown = null;
    try {
      data = await response.json();
    } catch {
      data = null;
    }
    return { status: response.status, data };
  }

  const isConflict = (status: number, data: unknown) => {
    const message = object(data)?.message;
    return status === 409 || (status === 422 && typeof message === 'string' && /\bsha\b/.test(message));
  };

  async function getFile(path: string): Promise<{ sha: string; bytes: Buffer } | null> {
    const { status, data } = await call('GET', path);
    if (status === 404) return null;
    const file = object(data);
    if (status !== 200 || !file || file.type !== 'file' || typeof file.sha !== 'string' || file.encoding !== 'base64' || typeof file.content !== 'string') {
      throw failed(status, path);
    }
    return { sha: file.sha, bytes: Buffer.from(file.content, 'base64') };
  }

  async function put(path: string, bytes: Buffer, sha: string | null, verb: 'create' | 'update' | 'upload'): Promise<WriteResult> {
    const { status, data } = await call('PUT', path, {
      message: `blog: ${verb} ${path}`,
      content: bytes.toString('base64'),
      branch,
      ...(sha === null ? {} : { sha }),
    });
    if (isConflict(status, data)) return CONFLICT;
    const version = object(object(data)?.content)?.sha;
    if ((status !== 200 && status !== 201) || typeof version !== 'string') throw failed(status, path);
    return { ok: true, version };
  }

  return {
    async list(dir) {
      const path = checked(dir);
      const { status, data } = await call('GET', path);
      if (status === 404) return [];
      if (status !== 200 || !Array.isArray(data)) throw failed(status, path);
      return data
        .map(object)
        .filter((entry): entry is Json => entry?.type === 'file' && typeof entry.name === 'string')
        .map((entry) => String(entry.name))
        .sort();
    },

    async read(given) {
      const file = await getFile(checked(given));
      return file ? { path: given, text: file.bytes.toString('utf8'), version: file.sha } : null;
    },

    async write(given, text, expected) {
      return put(checked(given), Buffer.from(text, 'utf8'), expected, expected === null ? 'create' : 'update');
    },

    async writeBinary(given, bytes) {
      // Created only: GitHub refuses a PUT without a sha over an existing file (422 naming the sha), a conflict.
      return put(checked(given), Buffer.from(bytes), null, 'upload');
    },

    async remove(given, expected) {
      const path = checked(given);
      const { status, data } = await call('DELETE', path, { message: `blog: delete ${path}`, sha: expected, branch });
      if (status === 404 || isConflict(status, data)) return CONFLICT;
      if (status !== 200) throw failed(status, path);
      return { ok: true, version: '' };
    },
  };
}
