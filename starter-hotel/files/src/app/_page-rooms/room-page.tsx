import Link from 'next/link';
import { notFound } from 'next/navigation';
import { useId, type ComponentProps } from 'react';
import { Breadcrumbs } from './_parts/breadcrumbs/breadcrumbs';
import { BREADCRUMBS_LABELS, type BreadcrumbsLabels } from './_parts/breadcrumbs/labels';
import { BREADCRUMBS_LABELS_DE } from './_parts/breadcrumbs/labels.de';
import { GallerySection } from './_sections/gallery/gallery-section';
import { GALLERY_LABELS, type GalleryLabels } from './_sections/gallery/labels';
import { GALLERY_LABELS_DE } from './_sections/gallery/labels.de';
import { CONTENT, ROOMS, SITE_URL, type RoomsContent } from './content';
import { fillLabel, ROOMS_LABELS, type RoomsLabels } from './labels';
import { ROOMS_LABELS_DE } from './labels.de';
import { formatCount, formatRoomSize, roomNeighbours, type RoomEntry } from './rooms';
import type { ImageComponent, LinkComponent, LinkItem } from './site-types';

export type RoomDetailProps = {
  room: RoomEntry;
  /** Every room, in order: the previous and the next link come from it. */
  rooms: RoomEntry[];
  /** Where the room pages are served (`<base>/<id>`); the overview is `base`. */
  base: string;
  /** Where "Ask about this room" points when the room has no `bookHref`: the contact page. */
  askHref: string;
  /** The page's language (BCP 47): numbers and sizes are written in it. */
  lang: string;
  /** The breadcrumb trail's first link. Absent: the trail starts at the overview. */
  home?: LinkItem;
  /** The site's absolute URL. With it, the breadcrumbs carry their BreadcrumbList data. */
  siteUrl?: string;
  /** The fixed strings; pass `ROOMS_LABELS_DE` from `./labels.de` for German. `overview` names the middle crumb. */
  labels?: Partial<RoomsLabels>;
  /** The parts' own strings: the breadcrumbs' and the gallery's (German: their `labels.de` sets). */
  partLabels?: { breadcrumbs?: Partial<BreadcrumbsLabels>; gallery?: Partial<GalleryLabels> };
  /** Renders every link to the site's own pages; pass next/link's Link in a Next app. Default: a plain `a`. */
  LinkComponent?: LinkComponent;
  /** Renders the gallery's thumbnails; pass a next/image wrapper in a Next app. Default: a plain lazy `img`. */
  ImageComponent?: ImageComponent;
};

function PlainLink(props: ComponentProps<LinkComponent>) {
  return <a {...props} />;
}

// Design tokens (Open Context token contract v1); each falls back to the kit's neutral look.
const INK = 'text-[var(--oc-ink,oklch(20.5%_0_none))]';
const INK_BODY = 'text-[var(--oc-ink-body,oklch(37.1%_0_none))]';
const INK_MUTED = 'text-[var(--oc-ink-muted,oklch(43.9%_0_none))]';
const HEADING_FONT = 'font-[family-name:var(--oc-font-heading)]';
const FOCUS =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--oc-focus,oklch(20.5%_0_none))]';
const WRAP = 'mx-auto box-border w-full max-w-6xl px-4 sm:px-6';
const H2 = `m-0 text-2xl font-bold ${HEADING_FONT}`;
const BODY = `m-0 mt-4 max-w-2xl text-base leading-relaxed ${INK_BODY}`;
const LIST = `m-0 mt-4 list-disc p-0 pl-6 text-base leading-relaxed ${INK_BODY}`;
const ACTION = `m-0 box-border inline-flex min-h-11 max-w-full items-center justify-center rounded-[calc(var(--oc-radius,0.25rem)*1.5)] border border-solid border-[var(--oc-brand,oklch(20.5%_0_none))] bg-[var(--oc-brand,oklch(20.5%_0_none))] px-5 py-2.5 text-center font-[family-name:var(--oc-font-body)] text-base font-medium wrap-anywhere text-[var(--oc-on-brand,#fff)] no-underline hover:border-[var(--oc-brand-hover,oklch(37.1%_0_none))] hover:bg-[var(--oc-brand-hover,oklch(37.1%_0_none))] ${FOCUS}`;
const PAGER_LINK = `box-border flex min-w-0 flex-col gap-1 rounded-[calc(var(--oc-radius,0.25rem)*2)] border border-solid border-[var(--oc-line,oklch(92.2%_0_none))] p-4 ${INK} no-underline hover:underline ${FOCUS}`;
const PAGER_LABEL = `text-xs font-semibold tracking-wide uppercase ${INK_MUTED}`;
const PAGER_TITLE = `text-base leading-snug font-semibold ${HEADING_FONT}`;

/**
 * One room type: breadcrumbs (with their BreadcrumbList data when `siteUrl` is given), the name as the page's `h1`,
 * its pictures in a gallery (a lightbox by keyboard), the description, the facts as a description list (size, guests,
 * beds, view: each row only when the room has it), the amenities, a titled accessibility region when the room is
 * accessible, "Book this room" (its booking page) or "Ask about this room" (`askHref`), then the previous and the next
 * room (none before the first, none after the last, no pager for one room). Server component; it takes its content
 * and labels as props, so a site in several languages renders it once per language. No price is drawn: there is none.
 */
export function RoomDetail({
  room,
  rooms,
  base,
  askHref,
  lang,
  home,
  siteUrl,
  labels,
  partLabels,
  LinkComponent: Anchor = PlainLink,
  ImageComponent,
}: RoomDetailProps) {
  const id = useId();
  const l = { ...ROOMS_LABELS, ...labels };
  const { previous, next } = roomNeighbours(rooms, room.id);
  const trail = [
    ...(home ? [home] : []),
    { href: base, label: l.overview },
    { href: `${base}/${room.id}`, label: room.name },
  ];
  const count = (n: number) => formatCount(n, lang);
  // the limits within "Sleeps N": the adults' whenever it is below N (a third guest must then be a child), the
  // children's only when the room takes children
  const limits = [
    room.occupancy.adults < room.occupancy.max ? fillLabel(l.adultsUpTo, { count: count(room.occupancy.adults) }) : null,
    room.occupancy.children ? fillLabel(l.childrenUpTo, { count: count(room.occupancy.children) }) : null,
  ].filter((line): line is string => Boolean(line));
  const guests = limits.length ? [limits.join(' · ')] : [];
  const facts: { term: string; details: string[] }[] = [
    ...(room.size ? [{ term: l.size, details: [formatRoomSize(room.size, lang, l)] }] : []),
    { term: l.occupancy, details: [fillLabel(l.sleeps, { count: count(room.occupancy.max) }), ...guests] },
    ...(room.beds.length
      ? [{ term: l.beds, details: room.beds.map((bed) => fillLabel(l.bed, { count: count(bed.count), label: bed.label })) }]
      : []),
    ...(room.view ? [{ term: l.view, details: [room.view] }] : []),
  ];

  return (
    <div className={`wrap-break-word ${INK}`}>
      <div className={`${WRAP} pt-10`}>
        <Breadcrumbs items={trail} baseUrl={siteUrl} labels={partLabels?.breadcrumbs} LinkComponent={Anchor} />
        <h1 className={`m-0 mt-8 text-4xl leading-tight font-bold ${HEADING_FONT}`}>{room.name}</h1>
      </div>

      <GallerySection
        content={{ title: fillLabel(l.photos, { name: room.name }), images: room.images }}
        labels={partLabels?.gallery}
        ImageComponent={ImageComponent}
      />

      <div className={`${WRAP} pb-16`}>
        {room.description.map((paragraph, i) => (
          <p key={i} className={i ? BODY : `m-0 max-w-2xl text-lg leading-relaxed ${INK}`}>
            {paragraph}
          </p>
        ))}

        <div className="mt-12 max-w-2xl">
          <h2 className={H2}>{l.facts}</h2>
          <dl className="m-0 mt-4 grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2">
            {facts.map((fact) => (
              <div key={fact.term} className="m-0 min-w-0">
                <dt className={`m-0 text-sm font-medium ${INK_MUTED}`}>{fact.term}</dt>
                {fact.details.map((detail, i) => (
                  <dd key={i} className={`m-0 mt-1 text-base ${i ? INK_BODY : INK}`}>
                    {detail}
                  </dd>
                ))}
              </div>
            ))}
          </dl>
        </div>

        {room.amenities.length ? (
          <div className="mt-12 max-w-2xl">
            <h2 className={H2}>{l.amenities}</h2>
            <ul className={LIST}>
              {room.amenities.map((amenity, i) => (
                <li key={i} className="m-0 mt-2 p-0 pl-1">
                  {amenity}
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {room.accessible ? (
          <section aria-labelledby={`${id}-accessibility`} className="mt-12 max-w-2xl">
            <h2 id={`${id}-accessibility`} className={H2}>
              {l.accessibility}
            </h2>
            {room.accessibility?.length ? (
              <ul className={LIST}>
                {room.accessibility.map((feature, i) => (
                  <li key={i} className="m-0 mt-2 p-0 pl-1">
                    {feature}
                  </li>
                ))}
              </ul>
            ) : (
              <p className={BODY}>{l.accessibleNote}</p>
            )}
          </section>
        ) : null}

        <p className="m-0 mt-12">
          {room.bookHref ? (
            // the booking engine's own page for the room: another site, so a plain link
            <a href={room.bookHref} className={ACTION}>
              {l.book}
            </a>
          ) : (
            <Anchor href={askHref} className={ACTION}>
              {l.ask}
            </Anchor>
          )}
        </p>
      </div>

      {previous || next ? (
        <div className={`${WRAP} pb-16`}>
          <nav aria-label={l.pager} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {previous ? (
              <Anchor href={`${base}/${previous.id}`} className={PAGER_LINK}>
                <span className={PAGER_LABEL}>{l.previous}</span> <span className={PAGER_TITLE}>{previous.name}</span>
              </Anchor>
            ) : null}
            {next ? (
              <Anchor href={`${base}/${next.id}`} className={`${PAGER_LINK} sm:col-start-2 sm:text-end`}>
                <span className={PAGER_LABEL}>{l.next}</span> <span className={PAGER_TITLE}>{next.name}</span>
              </Anchor>
            ) : null}
          </nav>
        </div>
      ) : null}
    </div>
  );
}

const LABELS = {
  en: { page: ROOMS_LABELS, breadcrumbs: BREADCRUMBS_LABELS, gallery: GALLERY_LABELS },
  de: { page: ROOMS_LABELS_DE, breadcrumbs: BREADCRUMBS_LABELS_DE, gallery: GALLERY_LABELS_DE },
};

export type RoomPageProps = {
  locale: 'en' | 'de';
  /** The room's id: its URL segment. An unknown id calls notFound(). */
  id: string;
  /** The title and rooms. Default: CONTENT[locale]. */
  content?: RoomsContent;
};

/** A room's page: `RoomDetail` with the sample content in `main`. `[room]/page.tsx` renders it with `LOCALE`. */
export function RoomPage({ locale, id, content = CONTENT[locale] }: RoomPageProps) {
  const room = content.rooms.find((candidate) => candidate.id === id);
  if (!room) notFound();
  const l = LABELS[locale];
  return (
    <main id="main" tabIndex={-1} className="outline-none">
      <RoomDetail
        room={room}
        rooms={content.rooms}
        base={ROOMS.base}
        askHref={ROOMS.askHref}
        lang={locale}
        home={{ href: '/', label: l.page.home }}
        siteUrl={SITE_URL}
        labels={{ ...l.page, overview: content.title }}
        partLabels={{ breadcrumbs: l.breadcrumbs, gallery: l.gallery }}
        LinkComponent={Link}
      />
    </main>
  );
}
