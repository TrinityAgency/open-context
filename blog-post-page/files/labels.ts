export type PostPageLabels = {
  /** The table of contents' title and navigation name. */
  contents: string;
  /** The related posts' heading. */
  related: string;
  /** Before the publishing date. */
  published: string;
  /** Before the date of the last change. */
  updated: string;
  /** The breadcrumb trail's first link, to the home page. */
  home: string;
  /** The breadcrumb trail's link to the blog index. */
  blog: string;
  /** The author box's heading (`authorBox`). */
  writtenBy: string;
  /** An author's website link in the author box (Author.url). */
  authorWebsite: string;
  /** The newer and older posts' navigation name (`pager`). */
  pager: string;
  /** Above the title of the post published after this one. */
  newer: string;
  /** Above the title of the post published before this one. */
  older: string;
  /** The link to where the post first appeared (front matter `source`). */
  firstPublished: (name: string) => string;
};

export const POST_PAGE_LABELS: PostPageLabels = {
  contents: 'On this page',
  related: 'Related posts',
  published: 'Published',
  updated: 'Updated',
  home: 'Home',
  blog: 'Blog',
  writtenBy: 'Written by',
  authorWebsite: 'Website',
  pager: 'Post navigation',
  newer: 'Newer post',
  older: 'Older post',
  firstPublished: (name) => `First published in ${name}`,
};
