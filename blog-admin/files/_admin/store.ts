// Where the dashboard reads and writes the blog's files. Two stores ship (folder-store.ts, github-store.ts); a site
// whose repository lives elsewhere writes its own against this interface. Paths are relative to the project's root,
// with `/` separators, and every store refuses one outside the blog's folders (inside.ts) before it touches anything.
//
// A version is what a store gives for a file's current text (the folder store: its sha256; the GitHub store: its blob
// sha). A write or a removal names the version it was opened at, and a store that finds the file changed since
// reports a conflict and overwrites nothing.

export type StoredFile = { path: string; text: string; version: string };

// A removal's version is '' (nothing is left).
export type WriteResult = { ok: true; version: string } | { ok: false; conflict: true };

export interface ContentStore {
  /** The file names in a folder (not its subfolders), sorted; [] when the folder is missing. */
  list(dir: string): Promise<string[]>;
  /** A text file with its version; null when it is missing. */
  read(path: string): Promise<StoredFile | null>;
  /** Writes a text file. `expected` null: the file must not exist yet; otherwise its version must still be this. */
  write(path: string, text: string, expected: string | null, message: string): Promise<WriteResult>;
  /**
   * Creates a binary file (an image). A file of that name already there is a conflict and stays as it is: a post may
   * show it, so the caller picks another name.
   */
  writeBinary(path: string, bytes: Uint8Array, message: string): Promise<WriteResult>;
  /** Removes a file whose version is still `expected`. */
  remove(path: string, expected: string, message: string): Promise<WriteResult>;
}

export const CONFLICT: WriteResult = { ok: false, conflict: true };
