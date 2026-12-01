// The owner's file: called once after every save the dashboard makes (a post written or deleted, an image uploaded,
// the authors or categories changed), after the file is in the store. Leave it empty, or make it start what puts the
// change live, e.g. call your host's deploy hook or start a rebuild. It runs on the server, inside the editor's
// request: keep it short, and throw if it fails, so the dashboard can say "saved, but the after-save step failed"
// (the save itself stays).
//
// The dashboard's own rules keep the network and the environment out of every other file; this one is yours.

export type SavedChange = {
  kind: 'post' | 'delete' | 'image' | 'authors' | 'categories';
  /** The file that changed, from the project's root (`content/blog/posts/<slug>.mdx`, `public/blog/<slug>/<name>`). */
  path: string;
};

export async function afterSave(change: SavedChange): Promise<void> {
  void change;
}
