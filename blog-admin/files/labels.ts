// Every string the dashboard shows. `{name}` marks a value filled in where it is shown (fill() in _ui/fill.ts); the
// labels stay plain strings, so the server can hand them to the forms in the browser.
export type AdminLabels = {
  /** The skip link before the header. */
  skip: string;
  /** After the site's name in the header. */
  dashboard: string;
  /** The header navigation's name. */
  navigation: string;
  posts: string;
  people: string;
  signOut: string;

  signInTitle: string;
  signInIntro: string;
  email: string;
  password: string;
  signIn: string;
  signingIn: string;
  /** One answer for a wrong password, an unknown email and too many attempts (it tells nothing more). */
  signInFailed: string;
  notConfiguredTitle: string;
  notConfigured: string;

  postsTitle: string;
  newPost: string;
  /** The list's caption. */
  postsCaption: string;
  /** The filter's navigation name. */
  filter: string;
  all: string;
  published: string;
  scheduled: string;
  draft: string;
  colTitle: string;
  colState: string;
  colDate: string;
  colCategory: string;
  colAuthors: string;
  noPosts: string;
  noPostsInState: string;
  /** Before the post files the blog cannot read. */
  brokenPosts: string;
  deleted: string;

  newTitle: string;
  editTitle: string;
  slug: string;
  slugHint: string;
  title: string;
  description: string;
  publishedAt: string;
  dateHint: string;
  updatedAt: string;
  authors: string;
  category: string;
  chooseCategory: string;
  tags: string;
  tagsHint: string;
  image: string;
  imageSrc: string;
  imageAlt: string;
  imageWidth: string;
  imageHeight: string;
  draftField: string;
  more: string;
  lang: string;
  langHint: string;
  source: string;
  sourceName: string;
  sourceUrl: string;
  sourceCanonical: string;
  body: string;
  bodyHint: string;
  save: string;
  saving: string;
  deletePost: string;
  /** `{line}` the body's line, `{message}` the blog's refusal. */
  bodyError: string;
  saved: string;
  liveNextBuild: string;
  /** `{date}` the publication date. */
  liveScheduled: string;
  liveDraft: string;
  hookFailed: string;
  invalid: string;
  conflict: string;
  signedOut: string;
  signInAgain: string;
  /** The post file cannot be read; `{message}` says why. */
  brokenPost: string;

  formatting: string;
  heading: string;
  bold: string;
  italic: string;
  link: string;
  list: string;
  insertImage: string;
  preview: string;
  previewing: string;
  previewFrame: string;

  pictures: string;
  picturesIntro: string;
  picturesLater: string;
  file: string;
  alt: string;
  upload: string;
  uploading: string;
  uploaded: string;
  /** The server refused the upload before the dashboard saw it (a request size limit). */
  uploadRefused: string;
  tryAgain: string;

  deleteTitle: string;
  /** `{title}` the post's title. */
  deleteQuestion: string;
  deleteConfirm: string;
  keep: string;
  deleteConflict: string;

  peopleTitle: string;
  authorsTitle: string;
  categoriesTitle: string;
  id: string;
  idHint: string;
  name: string;
  bio: string;
  url: string;
  categoryDescription: string;
  addAuthor: string;
  addCategory: string;
  saveRow: string;
  remove: string;
  /** `{posts}` the slugs of the posts that name it. */
  inUse: string;
  personSaved: string;
  personRemoved: string;
  personConflict: string;
  noAuthors: string;
  noCategories: string;

  slugTaken: string;
  slugInvalid: string;
  fileMissing: string;
  fileType: string;
  fileSize: string;
  altMissing: string;
  nameTaken: string;
  idTaken: string;
  unreadable: string;
  /** The dashboard's own body rules (no code, no components, attributes as text). */
  bodyExpression: string;
  bodyComponent: string;
  bodyAttribute: string;
  /** The store did not answer or refused: nothing was written. */
  storeFailed: string;
  previewFailed: string;
};

export const ADMIN_LABELS: AdminLabels = {
  skip: 'Skip to content',
  dashboard: 'Blog admin',
  navigation: 'Dashboard',
  posts: 'Posts',
  people: 'Authors and categories',
  signOut: 'Sign out',

  signInTitle: 'Sign in',
  signInIntro: 'Sign in with your email and password to edit the blog.',
  email: 'Email',
  password: 'Password',
  signIn: 'Sign in',
  signingIn: 'Signing in …',
  signInFailed: 'The email or the password is wrong, or there were too many attempts. Please try again later.',
  notConfiguredTitle: 'The blog admin is not set up',
  notConfigured: 'This dashboard is not configured on this server, so nobody can sign in. Whoever runs the site sets it up as its README describes.',

  postsTitle: 'Posts',
  newPost: 'New post',
  postsCaption: 'Posts, newest first',
  filter: 'Show posts',
  all: 'All',
  published: 'Published',
  scheduled: 'Scheduled',
  draft: 'Draft',
  colTitle: 'Title',
  colState: 'State',
  colDate: 'Date',
  colCategory: 'Category',
  colAuthors: 'Authors',
  noPosts: 'No posts yet.',
  noPostsInState: 'No posts in this state.',
  brokenPosts: 'These post files cannot be read, so they are not listed:',
  deleted: 'The post was deleted. It leaves the site with the next build.',

  newTitle: 'New post',
  editTitle: 'Edit post',
  slug: 'Slug',
  slugHint: 'The last part of the post’s address: lowercase letters and digits joined by hyphens. It cannot change later.',
  title: 'Title',
  description: 'Description',
  publishedAt: 'Publication date',
  dateHint: 'A date such as 2026-03-01, or a date and time with its offset such as 2026-03-01T09:00:00+01:00.',
  updatedAt: 'Updated (optional)',
  authors: 'Authors',
  category: 'Category',
  chooseCategory: 'Choose a category',
  tags: 'Tags (optional)',
  tagsHint: 'Separated by commas.',
  image: 'Cover image (optional)',
  imageSrc: 'Address',
  imageAlt: 'Alt text',
  imageWidth: 'Width',
  imageHeight: 'Height',
  draftField: 'Draft: hidden from the site',
  more: 'More',
  lang: 'Language (optional)',
  langHint: 'Only when the post is written in another language than the site, e.g. de or en-GB.',
  source: 'First published elsewhere (optional)',
  sourceName: 'Where',
  sourceUrl: 'Address (https)',
  sourceCanonical: 'The original is the canonical page',
  body: 'Text',
  bodyHint: 'Markdown (MDX). The preview shows it as the post page draws it.',
  save: 'Save',
  saving: 'Saving …',
  deletePost: 'Delete this post',
  bodyError: 'Line {line}: {message}',
  saved: 'Saved.',
  liveNextBuild: 'It goes live with the site’s next build.',
  liveScheduled: 'It is scheduled for {date} and goes live with the first build after that.',
  liveDraft: 'It is a draft: it stays hidden until Draft is cleared.',
  hookFailed: 'The after-save step failed. The save itself stands.',
  invalid: 'The post was not saved. Please fix the fields marked below.',
  conflict: 'This post was saved elsewhere since you opened it, so your save was not written. Your text is still here: copy what you need, then reload the page.',
  signedOut: 'Your session has ended, so nothing was saved. Your text is still here: sign in again in a new tab, then save again.',
  signInAgain: 'Sign in (opens a new tab)',
  brokenPost: 'This post file cannot be read: {message}',

  formatting: 'Formatting',
  heading: 'Heading',
  bold: 'Bold',
  italic: 'Italic',
  link: 'Link',
  list: 'List',
  insertImage: 'Image',
  preview: 'Preview',
  previewing: 'Drawing the preview …',
  previewFrame: 'Preview of the post',

  pictures: 'Pictures',
  picturesIntro: 'Upload a PNG, JPEG, WebP or AVIF picture of up to 5 MB, then paste its Markdown into the text.',
  picturesLater: 'Save the post once (a draft is fine) to add pictures.',
  file: 'Picture',
  alt: 'Alt text (what the picture shows)',
  upload: 'Upload',
  uploading: 'Uploading …',
  uploaded: 'Uploaded. Paste this into the text:',
  uploadRefused: 'The server refused this upload, probably because it limits how large a request can be (the dashboard’s README says how to raise it). The rest of the page is unchanged.',
  tryAgain: 'Try again',

  deleteTitle: 'Delete post',
  deleteQuestion: 'Delete “{title}”? The post file is removed; its pictures stay.',
  deleteConfirm: 'Delete',
  keep: 'Keep it',
  deleteConflict: 'The post changed since this page was opened, so it was not deleted. Open the post again before deleting it.',

  peopleTitle: 'Authors and categories',
  authorsTitle: 'Authors',
  categoriesTitle: 'Categories',
  id: 'Id',
  idHint: 'Lowercase letters and digits joined by hyphens. It cannot change later.',
  name: 'Name',
  bio: 'Bio (optional)',
  url: 'Link (optional)',
  categoryDescription: 'Description (optional)',
  addAuthor: 'Add an author',
  addCategory: 'Add a category',
  saveRow: 'Save',
  remove: 'Remove',
  inUse: 'Not removed: these posts still name it: {posts}.',
  personSaved: 'Saved.',
  personRemoved: 'Removed.',
  personConflict: 'The list was changed elsewhere since this page was opened, so nothing was written. Reload the page, then try again.',
  noAuthors: 'No authors yet.',
  noCategories: 'No categories yet.',

  slugTaken: 'Another post already has this slug.',
  slugInvalid: 'This is not a valid slug.',
  fileMissing: 'Please choose a picture.',
  fileType: 'Only PNG, JPEG, WebP and AVIF pictures are accepted (recognised by their content, not their name).',
  fileSize: 'The picture is larger than 5 MB.',
  altMissing: 'Please describe the picture.',
  nameTaken: 'Too many pictures have this name. Please rename the file.',
  idTaken: 'This id is already taken.',
  unreadable: 'This could not be read.',
  bodyExpression: 'Code in { } is not written through the dashboard (a comment {/* … */} is fine).',
  bodyComponent: 'Only the HTML elements a post needs, such as <p>, <img> or <details>, can be written here: no components, forms, frames or SVG.',
  bodyAttribute: 'Only the usual attributes, in lower case and as plain text, and links to a page, another site (https:), an email (mailto:) or a phone (tel:) can be written here.',
  storeFailed: 'Nothing was saved: the place the blog is stored did not answer. Your text is still here; please try again in a moment.',
  previewFailed: 'The preview could not be drawn. Your text is unchanged; please check it and try again.',
};
