// The store the configuration names, limited to the blog's own folders (content.ts's blogDir and imageDir). The
// GitHub store always talks to GitHub's own API at its default address.
import { ADMIN } from '../content';
import type { AdminConfig } from './config';
import { createFolderStore } from './folder-store';
import { createGithubStore } from './github-store';
import type { ContentStore } from './store';

export function storeFor(config: Extract<AdminConfig, { ok: true }>): ContentStore {
  const allowed = [ADMIN.blogDir, ADMIN.imageDir];
  const { store } = config;
  if (store.kind === 'folder') return createFolderStore(store.root, allowed);
  return createGithubStore({ repo: store.repo, branch: store.branch, token: store.token, allowed });
}
