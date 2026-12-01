# Blog Admin

A blog dashboard of the site's own, served at `/admin/blog`. Editors sign in with an email and a password and write
the blog's own files: posts (`content/blog/posts/*.mdx`), `authors.yaml`, `categories.yaml` and pictures under
`public/blog/`. Every save runs the blog's own schema and MDX compiler (the `blog-content` part inside this folder)
first, and nothing is written when they refuse, so the dashboard never writes a file the blog's build would stop on.

```bash
npx @trinity369/use blog-admin
```

It installs at `app/admin/blog/` (in a `src/` project, `src/app/admin/blog/`). The pages read the blog that the blog
pages (`blog-index-page`, `blog-post-page`, …) read: `content/blog/` at the project's root, as `content.ts` sets it.
`@/` in the examples below is the project's own alias (its root, or `src/`).

**It needs a blog on `blog-content` 2.1.0 or later:** `blog-index-page`, `blog-post-page` and `blog-author-page`
2.1.0, `blog-category-page` 3.1.0, or a starter from 2.2.0. The editor writes a post's language and the place it was
first published (`lang` and `source`), which an earlier blog refuses as unknown keys, so its next build stops on that
post. Update the blog pages first, or leave Language and "First published in" empty.

## Configuration

Everything is set in the server's environment, never in the repository. Missing or malformed configuration stops the
dashboard in every environment: it says it is not configured (and nothing more), and every action refuses.

| Variable | What |
|---|---|
| `BLOG_ADMIN_USERS` | The editors: `email:hash` pairs separated by commas. Make each hash with `hash-password.mjs`. |
| `BLOG_ADMIN_SECRET` | At least 32 characters; signs the session cookie. Changing it signs every editor out. |
| `BLOG_ADMIN_STORE` | `folder` or `github`: where saves go. There is no default. |
| `BLOG_ADMIN_FOLDER_ROOT` | The project's folder the folder store writes into (relative to the server's folder, which it is when unset). Never inside `.next`: a standalone server runs in `.next/standalone`, and the next build deletes what was saved there, so the dashboard refuses such a root. |
| `BLOG_ADMIN_GITHUB_REPO` | `owner/name` (the GitHub store). |
| `BLOG_ADMIN_GITHUB_BRANCH` | The branch to commit to (the GitHub store; `main` when unset). |
| `BLOG_ADMIN_GITHUB_TOKEN` | A fine-grained token with read and write access to the repository's contents (the GitHub store). |

A secret can come from `openssl rand -base64 48`.

Pictures of up to 5 MB are uploaded through a server action, and Next accepts 1 MB in one by default. Raise the
limit in `next.config.ts` (a little above 5 MB, for the form around the file):

```ts
const nextConfig = {
  experimental: { serverActions: { bodySizeLimit: '6mb' } },
};
```

Without it a picture over 1 MB is refused by the server before the dashboard sees it: the upload box says so, and the
rest of the page (the post's text too) stays as it was.

### An editor's password hash

```bash
node app/admin/blog/_admin/hash-password.mjs
```

It asks for the password without showing it and prints `scrypt:131072:8:1:<salt>:<key>`. It reads the password
from stdin and never from an argument, which would stay in the shell's history. Set
`BLOG_ADMIN_USERS=editor@example.com:<the printed hash>`; for several editors, separate the pairs with commas.

## Where it saves: two stores

- **The folder store** (`BLOG_ADMIN_STORE=folder`) writes into a checkout of the project on the server: for
  development (`next dev`), for tests, and for a self-hosted server that rebuilds the site after a save. A server
  that is not such a checkout (a container image, a copied standalone build) keeps the saves only until its next
  deploy: use the GitHub store there, or a store of your own.
- **The GitHub store** (`BLOG_ADMIN_STORE=github`) makes one commit per save on a branch, through GitHub's API with
  a fine-grained token: for a host that builds the site on every push. Its commits are named `blog: <verb> <path>`
  and never name the editor.

Both report a conflict, and overwrite nothing, when the file changed since its form was opened (another tab, another
editor, a commit). A site whose repository lives elsewhere writes its own store against `_admin/store.ts`'s
`ContentStore` and returns it from `_admin/store-for.ts`.

## What goes live when

The blog is built with the site, so a save goes live with the site's next build, and the dashboard says so after
every save. A post dated in the future is scheduled: it goes live with the first build after its date. A draft stays
hidden until Draft is cleared. A deleted post leaves the site with the next build; its pictures stay.

`_admin/after-save.ts` is yours: the dashboard calls `afterSave({ kind, path })` once after every save, so it can
start what puts the change live (a host's deploy hook, a rebuild). It is empty as installed. When it throws, the
dashboard says the save stands and the after-save step failed.

## Security

- **Every action checks the session itself**, before it reads any input or touches the store; a page's check never
  stands in for an action's. Next's own origin check on server actions stays on.
- **Passwords** are scrypt hashes (N 2^17, r 8, p 1: OWASP's floor). A wrong password and an unknown email get the
  same answer, and an unknown email still runs a full check, against a fixed dummy hash.
- **The session** is a cookie `oc_blog_admin`: the email, an expiry 12 hours on and a tie to the editor's password
  hash, signed with HMAC-SHA256. It is `HttpOnly`, `SameSite=Strict`, `Secure` in production, and sent only to the
  dashboard's own path: `ADMIN.base` in `content.ts` (`/admin/blog` as installed; move the folder and set `base` to
  match). Removing an editor from `BLOG_ADMIN_USERS`, or giving them a new password hash, ends their sessions;
  changing `BLOG_ADMIN_SECRET` ends everyone's. Once half a session has passed, the next save renews it.
- **Repeated failures:** after 5 failed sign-ins within 15 minutes, that email is refused, with the same message,
  until the window has passed, whatever address the attempts come from; after 20 from one address, that address is
  refused for every email. Each is counted on its own. The address is the last `X-Forwarded-For` entry (the one your
  proxy writes), else `X-Real-IP`. The counts live in the server process's memory: behind several server instances
  each keeps its own, and a restart clears them. Anyone can therefore keep an editor out for 15 minutes at a time by
  failing 5 times with that editor's email.
- **Load:** a password check holds 128 MiB for a moment, so at most two run at once and 64 wait; a sign-in beyond
  that is refused like a wrong password.
- **Files:** every name comes from a validated slug or id and a cleaned file name, and is written only inside the
  blog's content and picture folders (resolved, prefix-checked, no symbolic link followed).
- **Pictures** are recognised by their bytes (PNG, JPEG, WebP, AVIF; SVG refused), at most 5 MB, with alt text, and
  never replaced: an upload whose name is taken gets a number (`photo-2.png`).
- **A body written here is Markdown and the HTML a post needs, never code**, and what it may hold is a list, not a
  list of refusals. MDX runs whatever a `{ }` holds, on the server (in the preview, and at the site's build), and React
  writes most attributes as they are given, so the dashboard refuses, with the line:
  - a `{ }` that holds anything but a comment;
  - an element that is not one of the HTML elements a post needs (text, headings, lists, tables, quotes, `details`,
    `figure`, `img`, `picture`, `video`, `audio`; `_admin/body-rules.ts` lists them) or a custom element
    (`<sample-box>`): components (`<Callout>`), forms and their controls, frames, SVG and MathML are refused;
  - an attribute that is not one of the usual ones (`href`, `src`, `alt`, `title`, `class`, `id`, `lang`, `colspan`,
    `aria-…`, `data-…` and a few more), in lower case and written as text: event handlers, `style`, `HREF`, `ping`
    or `formaction` are refused;
  - a link (`href`, a Markdown link or a link definition) that does not go to a page of the site, a part of one
    (`#…`), another site (`http:`, `https:`), an email address (`mailto:`) or a phone number (`tel:`).

  Posts that need components or expressions are written in the repository, where the owner reviews them.
- **The preview** is drawn by the blog's own compiler with those rules, on the server, and shown in a sandboxed frame
  that allows nothing (no script, no same-origin access), whose page has a Content-Security-Policy of its own:
  pictures, media and fonts from the site only, and nothing else loads.
- **A store that does not answer** (GitHub's errors or a time-out after 30 seconds, a full disk) saves nothing; the
  dashboard says so and the form keeps every typed word. The server's log gets the store's message (a status and a
  path, never the token).
- **The folder store has no lock:** between a save's version check and its write, another save landing at that
  instant is not seen. Removing an author or a category checks the posts first, under the same limit.
- **Requests:** the dashboard asks no other host for anything but the GitHub store's API calls.
- The pages are never indexed (`noindex, nofollow`), drawn per request, and linked from nowhere on the site. Keep
  `/admin/blog` out of your sitemap and navigation.

## Usage with a starter

A starter keeps one blog per language under `content/blog/<locale>`: set `ADMIN.blogDir` in `content.ts` to that
folder (`content/blog/en`), and `ADMIN.imageDir` and `ADMIN.imageBase` to where its pictures live. The dashboard
draws its own header: if the root layout (`app/layout.tsx`) draws the site's header and footer, move them into a route
group's layout (`app/(site)/layout.tsx`, with the public pages beside it) so they do not wrap `/admin/blog`.

## Labels, keyboard and screen readers

Every string is in `labels.ts` (English) and `labels.de.ts` (German); `LOCALE` in `content.ts` picks the set, and a
screen takes `labels` to override single strings. The blog's own schema messages (a field the blog refuses) are shown
as the blog writes them, in English.

Each page has a skip link, one `h1` and a labelled navigation; the current page and the current filter are marked
with `aria-current`. Every field has its label; a refusal sits under its field and is tied to it with
`aria-describedby`. What an action answered (saved, when it goes live, a conflict, a session that ended) is announced
from a status region. The posts table has a caption and scrolls inside its own focusable region on a narrow screen.
The toolbar's buttons wrap the selection in the text area; the text area works without them.

## Client islands

- `_ui/sign-in-form.tsx`, `_ui/sign-out-button.tsx`, `_ui/post-form.tsx`, `_ui/image-upload.tsx`,
  `_ui/delete-form.tsx`, `_ui/people-forms.tsx`: the forms, which show their action's answer in place and work
  without JavaScript. With JavaScript the post form saves without resetting itself, so a refusal, a conflict or a
  session that ended leaves every typed word in place.
- `_ui/body-editor.tsx`: the text area's toolbar and the preview (it draws the preview's page with React's renderer,
  which is why `react-dom` is a peer).

## From 1.0.0

1.0.1 writes the body rules as a list of what a body may hold (1.0.0 refused a list of things, and a link in another
case, a `javascript:` address, a form or an SVG animation got past it), gives the preview's page its own
Content-Security-Policy, and sends the session cookie to `ADMIN.base` (1.0.0 fixed it at `/admin/blog`). A post saved
by 1.0.0 that holds an element or attribute the list leaves out still builds; the dashboard refuses it at its next
save, naming the line. Install 1.0.1 over 1.0.0 with the CLI; `content.ts` and `_admin/after-save.ts` are yours (save
them first, as every install overwrites the folder's files).

## Notes

- A post's front matter is written in the blog's key order; YAML comments and hand formatting in a post file are not
  kept by a save. Tags are comma-separated in the form, so a tag cannot hold a comma there.
- The dashboard compiles with the blog's own rules; remark or rehype plugins a project adds to its blog pages are not
  run by the preview or the save check.
- A post's slug and an author's or a category's id are fixed once they exist (links and posts name them).
- The sign-in limits, the session and every refusal are covered by the member's tests; `_admin/` holds the server
  code, `_ui/` the screens, and the route files only read the session and the store and pass the data in.
