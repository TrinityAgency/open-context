import { useId, type ComponentProps } from 'react';
import type { PostRow, PostState } from '../_admin/blog-files';
import type { AdminLabels } from '../labels';
import type { Author, Category, LinkComponent } from '../site-types';
import { CHIP, FOCUS, LINK, LIST, SMALL, TEXT } from './styles';

export type PostsTableProps = {
  rows: PostRow[];
  /** The state the list is filtered by (`?state=…`); none shows every post. */
  state?: PostState;
  authors: Author[];
  categories: Category[];
  base: string;
  locale: 'en' | 'de';
  labels: AdminLabels;
  LinkComponent?: LinkComponent;
};

function PlainLink(props: ComponentProps<LinkComponent>) {
  return <a {...props} />;
}

const STATES: PostState[] = ['published', 'scheduled', 'draft'];
const FILTER = `m-0 box-border inline-flex min-h-8 items-center rounded-full border border-solid border-[var(--oc-line-strong,oklch(87%_0_none))] bg-[var(--oc-surface,#fff)] px-3 py-1 text-sm text-[var(--oc-ink,oklch(20.5%_0_none))] no-underline hover:bg-[var(--oc-surface-sunk,oklch(97%_0_none))] aria-[current=page]:border-[var(--oc-brand,oklch(20.5%_0_none))] aria-[current=page]:bg-[var(--oc-brand,oklch(20.5%_0_none))] aria-[current=page]:text-[var(--oc-on-brand,#fff)] ${FOCUS}`;
const CELL = 'm-0 box-border border-b border-[var(--oc-line,oklch(92.2%_0_none))] px-3 py-2.5 text-left align-top text-sm text-[var(--oc-ink-body,oklch(37.1%_0_none))] wrap-anywhere';
const HEAD = 'm-0 box-border border-b border-[var(--oc-line-strong,oklch(87%_0_none))] bg-[var(--oc-surface-sunk,oklch(97%_0_none))] px-3 py-2 text-left align-bottom text-sm font-semibold text-[var(--oc-ink,oklch(20.5%_0_none))]';

/** A date (`YYYY-MM-DD`, UTC midnight) or a date-time as the list shows it, in UTC so server and browser agree. */
function shownDate(iso: string, locale: 'en' | 'de'): string {
  const at = /^\d{4}-\d{2}-\d{2}$/.test(iso) ? `${iso}T00:00:00Z` : iso;
  const time = Date.parse(at);
  return Number.isNaN(time) ? iso : new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(time));
}

/**
 * The posts, newest first, in a table with a caption: title (a link to its form), state, date, category and authors;
 * above it the counts per state, each a link that filters the list. Server component. On a narrow screen the table
 * scrolls inside its own region.
 */
export function PostsTable({ rows, state, authors, categories, base, locale, labels: l, LinkComponent: L = PlainLink }: PostsTableProps) {
  const id = useId();
  const counts = Object.fromEntries(STATES.map((s) => [s, rows.filter((row) => row.state === s).length])) as Record<PostState, number>;
  const shown = state ? rows.filter((row) => row.state === state) : rows;
  const authorName = new Map(authors.map((a) => [a.id, a.name]));
  const categoryName = new Map(categories.map((c) => [c.id, c.name]));
  return (
    <div className="m-0">
      <nav aria-label={l.filter} className="m-0 mt-6">
        <ul className={`${LIST} flex flex-wrap gap-2`}>
          <li className="m-0">
            <L href={base} aria-current={state ? undefined : 'page'} className={FILTER}>
              {`${l.all} (${rows.length})`}
            </L>
          </li>
          {STATES.map((s) => (
            <li key={s} className="m-0">
              <L href={`${base}?state=${s}`} aria-current={state === s ? 'page' : undefined} className={FILTER}>
                {`${l[s]} (${counts[s]})`}
              </L>
            </li>
          ))}
        </ul>
      </nav>
      {shown.length ? (
        <div role="region" aria-labelledby={`${id}-caption`} tabIndex={0} className={`m-0 mt-4 overflow-x-auto rounded-[var(--oc-radius,0.25rem)] ${FOCUS}`}>
          <table className="m-0 w-full min-w-[40rem] border-collapse border-spacing-0 text-left">
            <caption id={`${id}-caption`} className="m-0 pb-2 text-left text-sm text-[var(--oc-ink-muted,oklch(43.9%_0_none))]">
              {state ? `${l.postsCaption}: ${l[state]}` : l.postsCaption}
            </caption>
            <thead>
              <tr>
                <th scope="col" className={HEAD}>
                  {l.colTitle}
                </th>
                <th scope="col" className={HEAD}>
                  {l.colState}
                </th>
                <th scope="col" className={HEAD}>
                  {l.colDate}
                </th>
                <th scope="col" className={HEAD}>
                  {l.colCategory}
                </th>
                <th scope="col" className={HEAD}>
                  {l.colAuthors}
                </th>
              </tr>
            </thead>
            <tbody>
              {shown.map((row) => (
                <tr key={row.slug}>
                  <td className={CELL}>
                    <L href={`${base}/posts/${row.slug}`} className={`${LINK} font-medium`}>
                      {row.title}
                    </L>
                  </td>
                  <td className={CELL}>
                    <span className={CHIP}>{l[row.state]}</span>
                  </td>
                  <td className={`${CELL} whitespace-nowrap`}>
                    <time dateTime={row.publishedAt}>{shownDate(row.publishedAt, locale)}</time>
                  </td>
                  <td className={CELL}>{categoryName.get(row.category) ?? row.category}</td>
                  <td className={CELL}>{row.authorIds.map((a) => authorName.get(a) ?? a).join(', ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className={`${TEXT} mt-4`}>{rows.length ? l.noPostsInState : l.noPosts}</p>
      )}
    </div>
  );
}

/** The post files the blog cannot read (left out of the list), so the owner can fix them. */
export function BrokenPosts({ slugs, labels: l }: { slugs: string[]; labels: AdminLabels }) {
  if (!slugs.length) return null;
  return (
    <div className="m-0 mt-6">
      <p className={SMALL}>{l.brokenPosts}</p>
      <ul className="m-0 mt-2 list-disc pl-5 text-sm text-[var(--oc-ink,oklch(20.5%_0_none))]">
        {slugs.map((slug) => (
          <li key={slug} className="m-0">
            {slug}
          </li>
        ))}
      </ul>
    </div>
  );
}
