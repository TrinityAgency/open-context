// The folder store: the blog's files in a writable checkout of the project (development, tests, a self-hosted server
// that rebuilds after a save). A version is the sha256 of a file's text. It follows no symbolic link: one anywhere on
// a path, from the project root to the file, is refused.
//
// There is no lock. A write checks the version, then writes, and another save landing between the two is not seen;
// a new file (a post, an image) is created exclusively, so two creates of one name cannot both succeed and an upload
// never replaces an image. Commit messages are ignored.
import { createHash, randomBytes } from 'node:crypto';
import { lstat, mkdir, readFile, readdir, rename, unlink, writeFile } from 'node:fs/promises';
import { basename, dirname, join, relative, sep } from 'node:path';
import { inside } from './inside';
import { CONFLICT, type ContentStore } from './store';

const versionOf = (text: string) => createHash('sha256').update(text, 'utf8').digest('hex');
const code = (error: unknown) => (typeof error === 'object' && error !== null ? (error as { code?: unknown }).code : undefined);

// Every segment from the root to `abs` that exists must be a plain folder or file, never a symbolic link.
async function refuseLinks(root: string, abs: string, rel: string): Promise<void> {
  let at = root;
  for (const part of relative(root, abs).split(sep)) {
    at = join(at, part);
    let info;
    try {
      info = await lstat(at);
    } catch (error) {
      if (code(error) === 'ENOENT') return;
      throw error;
    }
    if (info.isSymbolicLink()) throw new Error(`blog-admin: ${rel} passes through a symbolic link`);
  }
}

async function currentText(abs: string): Promise<string | null> {
  try {
    return await readFile(abs, 'utf8');
  } catch (error) {
    if (code(error) === 'ENOENT') return null;
    throw error;
  }
}

// The folders a file needs, made and checked again (nothing may have linked them meanwhile).
async function makeFolders(root: string, abs: string, rel: string): Promise<void> {
  await mkdir(dirname(abs), { recursive: true });
  await refuseLinks(root, abs, rel);
}

// Replaces a file through a hidden temporary one beside it, so a reader never sees half a file.
async function replace(abs: string, data: string): Promise<void> {
  const temporary = join(dirname(abs), `.${basename(abs)}.${randomBytes(6).toString('hex')}.tmp`);
  await writeFile(temporary, data, { flag: 'wx' });
  try {
    await rename(temporary, abs);
  } catch (error) {
    await unlink(temporary).catch(() => undefined);
    throw error;
  }
}

export function createFolderStore(root: string, allowed: string[]): ContentStore {
  const open = async (rel: string) => {
    const abs = inside(root, rel, allowed);
    await refuseLinks(root, abs, rel);
    return abs;
  };

  return {
    async list(dir) {
      const abs = await open(dir);
      try {
        const entries = await readdir(abs, { withFileTypes: true });
        return entries.filter((entry) => entry.isFile()).map((entry) => entry.name).sort();
      } catch (error) {
        if (code(error) === 'ENOENT') return [];
        throw error;
      }
    },

    async read(path) {
      const text = await currentText(await open(path));
      return text === null ? null : { path, text, version: versionOf(text) };
    },

    async write(path, text, expected) {
      const abs = await open(path);
      const current = await currentText(abs);
      if (expected === null ? current !== null : current === null || versionOf(current) !== expected) return CONFLICT;
      await makeFolders(root, abs, path);
      if (expected === null) {
        try {
          await writeFile(abs, text, { flag: 'wx' });
        } catch (error) {
          if (code(error) === 'EEXIST') return CONFLICT;
          throw error;
        }
      } else {
        await replace(abs, text);
      }
      return { ok: true, version: versionOf(text) };
    },

    async writeBinary(path, bytes) {
      const abs = await open(path);
      await makeFolders(root, abs, path);
      try {
        await writeFile(abs, bytes, { flag: 'wx' });
      } catch (error) {
        if (code(error) === 'EEXIST') return CONFLICT;
        throw error;
      }
      return { ok: true, version: createHash('sha256').update(bytes).digest('hex') };
    },

    async remove(path, expected) {
      const abs = await open(path);
      const current = await currentText(abs);
      if (current === null || versionOf(current) !== expected) return CONFLICT;
      await unlink(abs);
      return { ok: true, version: '' };
    },
  };
}
