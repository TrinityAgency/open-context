import type { ComponentProps, ReactNode } from 'react';
import type { Hook, Live, SaveState, SignInState } from '../_admin/action-state';
import type { PostRow, PostState } from '../_admin/blog-files';
import type { PostValues } from '../_admin/form-values';
import { ADMIN_LABELS_DE } from '../labels.de';
import { ADMIN_LABELS, type AdminLabels } from '../labels';
import type { Author, Category, LinkComponent } from '../site-types';
import { DeleteForm, type DeleteAction } from './delete-form';
import { fill } from './fill';
import { ImageUpload, type UploadAction } from './image-upload';
import { Notice } from './notice';
import { PeopleForms, type PersonAction } from './people-forms';
import { PostForm, type SaveAction } from './post-form';
import type { PreviewAction } from './body-editor';
import { BrokenPosts, PostsTable } from './posts-table';
import { SignInForm, type SignInAction } from './sign-in-form';
import { H1, H2, LINK, MAIN, PRIMARY, SECONDARY, TEXT } from './styles';

// The dashboard's screens: each draws its own `main` with one `h1`, from data its route file reads (the session and
// the store) and passes in, so a screen also draws with sample data. Server components; the forms are islands.

type Common = { locale: 'en' | 'de'; labels?: Partial<AdminLabels>; LinkComponent?: LinkComponent };

/** The labels for a page: the language's set, with any given ones over it. */
export function adminLabels(locale: 'en' | 'de', labels?: Partial<AdminLabels>): AdminLabels {
  return { ...(locale === 'de' ? ADMIN_LABELS_DE : ADMIN_LABELS), ...labels };
}

function PlainLink(props: ComponentProps<LinkComponent>) {
  return <a {...props} />;
}

function Main({ title, children, aside }: { title: string; children?: ReactNode; aside?: ReactNode }) {
  return (
    <main id="main" tabIndex={-1} className={MAIN}>
      <div className="m-0 flex flex-wrap items-center justify-between gap-4">
        <h1 className={H1}>{title}</h1>
        {aside}
      </div>
      {children}
    </main>
  );
}

/** The sign-in page; without configuration it says only that the dashboard is not set up, and shows no form. */
export function SignInScreen({ configured, signIn, locale, labels, initial }: Common & { configured: boolean; signIn: SignInAction; initial?: SignInState }) {
  const l = adminLabels(locale, labels);
  if (!configured) {
    return (
      <Main title={l.notConfiguredTitle}>
        <p className={`${TEXT} mt-4 max-w-2xl`}>{l.notConfigured}</p>
      </Main>
    );
  }
  return (
    <Main title={l.signInTitle}>
      <div className="m-0 mt-4 max-w-md">
        <p className={TEXT}>{l.signInIntro}</p>
        <div className="m-0 mt-6">
          <SignInForm signIn={signIn} labels={l} initial={initial} />
        </div>
      </div>
    </Main>
  );
}

/** The post list: counts and a filter per state, the table, a link to a new post. */
export function PostsScreen({
  rows,
  broken,
  state,
  authors,
  categories,
  deleted,
  base,
  locale,
  labels,
  LinkComponent: L = PlainLink,
}: Common & { rows: PostRow[]; broken: string[]; state?: PostState; authors: Author[]; categories: Category[]; deleted?: boolean; base: string }) {
  const l = adminLabels(locale, labels);
  return (
    <Main
      title={l.postsTitle}
      aside={
        <L href={`${base}/new`} className={PRIMARY}>
          {l.newPost}
        </L>
      }
    >
      <Notice className="m-0 mt-6">{deleted ? <p className="m-0">{l.deleted}</p> : null}</Notice>
      <PostsTable rows={rows} state={state} authors={authors} categories={categories} base={base} locale={locale} labels={l} LinkComponent={L} />
      <BrokenPosts slugs={broken} labels={l} />
    </Main>
  );
}

export type PostScreenProps = Common & {
  mode: 'new' | 'edit';
  values: PostValues;
  version: string;
  authors: Author[];
  categories: Category[];
  base: string;
  save: SaveAction;
  preview: PreviewAction;
  upload: UploadAction;
  maxImageBytes: number;
  /** A new post just saved, opened here for editing. */
  opened?: { live: Live; publishedAt: string; hook: Hook };
  initial?: SaveState;
};

/** A new post, or one being edited: the form, then (for a saved post) its pictures and the way to delete it. */
export function PostScreen(props: PostScreenProps) {
  const { mode, values, base, locale, LinkComponent: L = PlainLink } = props;
  const l = adminLabels(locale, props.labels);
  const signInHref = `${base}/sign-in`;
  return (
    <Main title={mode === 'new' ? l.newTitle : l.editTitle}>
      <div className="m-0 mt-2 max-w-3xl">
        <PostForm
          mode={mode}
          values={values}
          version={props.version}
          authors={props.authors.map(({ id, name }) => ({ id, name }))}
          categories={props.categories.map(({ id, name }) => ({ id, name }))}
          save={props.save}
          preview={props.preview}
          locale={locale}
          signInHref={signInHref}
          labels={l}
          opened={props.opened}
          initial={props.initial}
        />
        <hr className="m-0 my-10 border-0 border-t border-solid border-[var(--oc-line,oklch(92.2%_0_none))]" />
        {mode === 'edit' ? (
          <>
            <ImageUpload slug={values.slug} upload={props.upload} maxBytes={props.maxImageBytes} signInHref={signInHref} labels={l} />
            <hr className="m-0 my-10 border-0 border-t border-solid border-[var(--oc-line,oklch(92.2%_0_none))]" />
            <L href={`${base}/posts/${values.slug}/delete`} className={LINK}>
              {l.deletePost}
            </L>
          </>
        ) : (
          <section className="m-0">
            <h2 className={H2}>{l.pictures}</h2>
            <p className={`${TEXT} mt-2`}>{l.picturesLater}</p>
          </section>
        )}
      </div>
    </Main>
  );
}

/** A file the blog cannot read (a post, or the authors or categories): what is wrong with it, and no form. */
export function ProblemScreen({ title, message, children }: { title: string; message: string; children?: ReactNode }) {
  return (
    <Main title={title}>
      <p className={`${TEXT} mt-4 max-w-3xl`}>{message}</p>
      {children}
    </Main>
  );
}

/** The confirmation before a post is deleted. */
export function DeleteScreen({
  slug,
  title,
  version,
  base,
  remove,
  locale,
  labels,
  LinkComponent: L = PlainLink,
}: Common & { slug: string; title: string; version: string; base: string; remove: DeleteAction }) {
  const l = adminLabels(locale, labels);
  return (
    <Main title={l.deleteTitle}>
      <p className={`${TEXT} mt-4 max-w-2xl`}>{fill(l.deleteQuestion, { title })}</p>
      <div className="m-0 mt-6 flex flex-wrap items-end gap-3">
        <DeleteForm slug={slug} version={version} signInHref={`${base}/sign-in`} remove={remove} labels={l} />
        <L href={`${base}/posts/${slug}`} className={SECONDARY}>
          {l.keep}
        </L>
      </div>
    </Main>
  );
}

/** The authors and the categories, each with its forms. */
export function PeopleScreen({
  authors,
  categories,
  versions,
  base,
  save,
  remove,
  locale,
  labels,
}: Common & {
  authors: Author[];
  categories: Category[];
  /** The two files' versions ('' while one does not exist). */
  versions: { authors: string; categories: string };
  base: string;
  save: PersonAction;
  remove: PersonAction;
}) {
  const l = adminLabels(locale, labels);
  const signInHref = `${base}/sign-in`;
  return (
    <Main title={l.peopleTitle}>
      <div className="m-0 mt-2 grid max-w-3xl grid-cols-1 gap-12">
        <section aria-labelledby="authors-title" className="m-0">
          <h2 id="authors-title" className={H2}>
            {l.authorsTitle}
          </h2>
          <PeopleForms
            kind="author"
            rows={authors.map(({ id, name, bio, url }) => ({ id, name, bio, url }))}
            version={versions.authors}
            save={save}
            remove={remove}
            signInHref={signInHref}
            labels={l}
          />
        </section>
        <section aria-labelledby="categories-title" className="m-0">
          <h2 id="categories-title" className={H2}>
            {l.categoriesTitle}
          </h2>
          <PeopleForms
            kind="category"
            rows={categories.map(({ id, name, description }) => ({ id, name, description }))}
            version={versions.categories}
            save={save}
            remove={remove}
            signInHref={signInHref}
            labels={l}
          />
        </section>
      </div>
    </Main>
  );
}
