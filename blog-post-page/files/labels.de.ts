import type { PostPageLabels } from './labels';

export const POST_PAGE_LABELS_DE: PostPageLabels = {
  contents: 'Auf dieser Seite',
  related: 'Ähnliche Beiträge',
  published: 'Veröffentlicht',
  updated: 'Aktualisiert',
  home: 'Startseite',
  blog: 'Blog',
  writtenBy: 'Verfasst von',
  authorWebsite: 'Website',
  pager: 'Beitragsnavigation',
  newer: 'Neuerer Beitrag',
  older: 'Älterer Beitrag',
  firstPublished: (name) => `Zuerst erschienen in ${name}`,
};
