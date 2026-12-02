import Link from 'next/link';
import type { ComponentProps } from 'react';
import { CONTENT, ROOMS, type RoomsContent } from './content';
import { fillLabel, ROOMS_LABELS, type RoomsLabels } from './labels';
import { ROOMS_LABELS_DE } from './labels.de';
import { formatCount, formatRoomSize, type RoomEntry } from './rooms';
import type { ImageComponent, LinkComponent } from './site-types';

export type RoomsOverviewProps = {
  /** The page's `h1`. */
  title: string;
  intro?: string;
  rooms: RoomEntry[];
  /** Where the room pages are served: a card links to `<base>/<id>`. */
  base: string;
  /** The page's language (BCP 47): numbers and sizes are written in it. */
  lang: string;
  /** The fixed strings; pass `ROOMS_LABELS_DE` from `./labels.de` for German. */
  labels?: Partial<RoomsLabels>;
  /** Renders every link; pass next/link's Link in a Next app. Default: a plain `a`. */
  LinkComponent?: LinkComponent;
  /** Renders the cards' pictures; pass a next/image wrapper in a Next app. Default: a plain lazy `img`. */
  ImageComponent?: ImageComponent;
};

function PlainLink(props: ComponentProps<LinkComponent>) {
  return <a {...props} />;
}
function PlainImage({ src, alt, width, height, className }: ComponentProps<ImageComponent>) {
  return <img src={src} alt={alt} width={width} height={height} loading="lazy" decoding="async" className={className} />;
}

// Design tokens (Open Context token contract v1); each falls back to the kit's neutral look.
const INK = 'text-[var(--oc-ink,oklch(20.5%_0_none))]';
const INK_BODY = 'text-[var(--oc-ink-body,oklch(37.1%_0_none))]';
const INK_MUTED = 'text-[var(--oc-ink-muted,oklch(43.9%_0_none))]';
const HEADING_FONT = 'font-[family-name:var(--oc-font-heading)]';
// the card context row (surface, line, radius × 2); the name's link stretches over the whole card
const CARD = `relative box-border flex h-full min-w-0 flex-col overflow-hidden rounded-[calc(var(--oc-radius,0.25rem)*2)] border border-solid border-[var(--oc-line,oklch(92.2%_0_none))] bg-[var(--oc-surface,#fff)] ${INK}`;
const NAME_LINK = `${INK} no-underline after:absolute after:inset-0 after:content-[''] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--oc-focus,oklch(20.5%_0_none))]`;
const MARK = `m-0 box-border inline-flex max-w-full items-center gap-1.5 self-start rounded-full bg-[var(--oc-surface-sunk,oklch(97%_0_none))] px-2.5 py-1 text-xs font-semibold ${INK}`;

function AccessibleIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="block size-3.5 shrink-0">
      <circle cx="10" cy="3.5" r="1.5" />
      <path d="M4 7h12M10 7v5m0 0-3 5.5m3-5.5 3 5.5" />
    </svg>
  );
}

/**
 * The room types' overview: the title as the `h1`, the intro, and a card per room (its first picture, its name as an
 * `h2` linking to its page, the size and how many it sleeps, its first three amenities and an "Accessible" mark on an
 * accessible room); one column, two from `sm`, three from `lg`. Server component; it takes its content and labels as
 * props, so a site in several languages renders it once per language.
 */
export function RoomsOverview({
  title,
  intro,
  rooms,
  base,
  lang,
  labels,
  LinkComponent: Anchor = PlainLink,
  ImageComponent: Picture = PlainImage,
}: RoomsOverviewProps) {
  const l = { ...ROOMS_LABELS, ...labels };
  return (
    <div className={`mx-auto box-border w-full max-w-6xl px-4 py-12 wrap-break-word sm:px-6 ${INK}`}>
      <h1 className={`m-0 text-4xl leading-tight font-bold ${HEADING_FONT}`}>{title}</h1>
      {intro ? <p className={`m-0 mt-4 max-w-2xl text-lg leading-relaxed ${INK_BODY}`}>{intro}</p> : null}
      <ul data-rooms className="m-0 mt-10 grid list-none grid-cols-1 gap-6 p-0 sm:grid-cols-2 lg:grid-cols-3">
        {rooms.map((room) => {
          const facts = [
            room.size ? formatRoomSize(room.size, lang, l) : null,
            fillLabel(l.sleeps, { count: formatCount(room.occupancy.max, lang) }),
          ].filter(Boolean);
          const first = room.images[0];
          return (
            <li key={room.id} className="m-0 min-w-0 p-0">
              <div className={CARD}>
                {first ? (
                  // the room's picture as decoration: its name names the card's link
                  <Picture
                    src={first.src}
                    alt=""
                    width={first.width}
                    height={first.height}
                    className="m-0 block aspect-[3/2] h-auto w-full object-cover"
                  />
                ) : null}
                <div className="box-border flex min-w-0 flex-1 flex-col gap-3 p-5">
                  <h2 className={`m-0 text-xl leading-snug font-semibold ${HEADING_FONT}`}>
                    <Anchor href={`${base}/${room.id}`} className={NAME_LINK}>
                      {room.name}
                    </Anchor>
                  </h2>
                  <p className={`m-0 text-sm font-medium ${INK_MUTED}`}>{facts.join(' · ')}</p>
                  {room.amenities.length ? (
                    <ul className={`m-0 list-disc p-0 pl-5 text-base leading-relaxed ${INK_BODY}`}>
                      {room.amenities.slice(0, 3).map((amenity, i) => (
                        <li key={i} className="m-0 p-0 pl-1">
                          {amenity}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  {room.accessible ? (
                    <p className={MARK}>
                      <AccessibleIcon />
                      <span className="min-w-0">{l.accessible}</span>
                    </p>
                  ) : null}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

const LABELS = { en: ROOMS_LABELS, de: ROOMS_LABELS_DE };

export type RoomsPageProps = {
  locale: 'en' | 'de';
  /** The title, intro and rooms. Default: CONTENT[locale]. */
  content?: RoomsContent;
};

/** The overview page: `RoomsOverview` with the sample content in `main`. `page.tsx` renders it with `LOCALE`. */
export function RoomsPage({ locale, content = CONTENT[locale] }: RoomsPageProps) {
  return (
    <main id="main" tabIndex={-1} className="outline-none">
      <RoomsOverview
        title={content.title}
        intro={content.intro}
        rooms={content.rooms}
        base={ROOMS.base}
        lang={locale}
        labels={LABELS[locale]}
        LinkComponent={Link}
      />
    </main>
  );
}
