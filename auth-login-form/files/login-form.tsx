import type { ComponentProps, ReactNode } from 'react';
import { LOGIN_LABELS, type LoginLabels } from './labels';
import { LoginFields } from './login-fields';
import { providerText, type LoginAction, type LoginProvider, type LoginState } from './login';
import type { ImageComponent, ImageRef, LinkComponent, LinkItem, Testimonial } from './site-types';

function PlainLink(props: ComponentProps<LinkComponent>) {
  return <a {...props} />;
}

function PlainImage({ src, alt, width, height, className }: ComponentProps<ImageComponent>) {
  return <img src={src} alt={alt} width={width} height={height} className={className} />;
}

/** The layouts, in the manifest's order: the first is the default. */
export type LoginLayout = 'card' | 'split' | 'minimal';

/** What stands beside the form in `split`: a picture, a quote, or the quote under the picture. Without either `split` draws `card`. */
export type LoginAside = { image?: ImageRef; quote?: Omit<Testimonial, 'image'> };

export type LoginFormProps = {
  /** Your server action: a `'use server'` function that answers a `LoginState` (see the README). */
  action: LoginAction;
  /** What the page starts with; default `{ status: 'idle' }`. Pass `{ status: 'ended' }` when a session ran out. */
  state?: LoginState;
  /**
   * `card` (default): the title and the form in one framed card. `split`: the form beside `aside` from md (the form
   * first on a phone); without `aside` it draws `card`. `minimal`: the form alone, no heading, no frame.
   */
  layout?: LoginLayout;
  aside?: LoginAside;
  /** Other ways to sign in, below the form: a link or a form of their own each. */
  providers?: LoginProvider[];
  /** "Forgot your password?", beside the password's label. Absent: no link. */
  forgot?: LinkItem;
  /** "Email me a link", among the other ways to sign in. Absent: no button. */
  emailLink?: LinkItem;
  /** "No account yet? Sign up", the last line. Absent: no line. */
  signUp?: LinkItem;
  /** Where to go after signing in, as the page was asked for (check it with `returnPath` in the action). */
  returnTo?: string;
  /** `1` (default) draws the title as an `h1`; `2` for a page that has one already. */
  headingLevel?: 1 | 2;
  id?: string;
  labels?: Partial<LoginLabels>;
  /** Renders the links; pass next/link's Link in a Next app. Default: a plain `a`. */
  LinkComponent?: LinkComponent;
  /** Renders the aside's picture; pass a next/image wrapper in a Next app. Default: a plain `img`. */
  ImageComponent?: ImageComponent;
  className?: string;
};

// The colours, radius and fonts are the token contract's (design-tokens), each with its default, so the form without a
// design system draws neutral. The frames break a word wider than themselves.
const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--oc-focus,oklch(20.5%_0_none))]';
const INK = 'text-[var(--oc-ink,oklch(20.5%_0_none))]';
const BODY_FONT = 'font-[family-name:var(--oc-font-body)]';
const HEADING_FONT = 'font-[family-name:var(--oc-font-heading)]';
const FRAME = `box-border min-w-0 wrap-break-word ${INK} ${BODY_FONT}`;
const ROOT: Record<LoginLayout, string> = {
  card: `mx-auto w-full max-w-[26rem] rounded-[calc(var(--oc-radius,0.25rem)*2)] border border-solid border-[var(--oc-line,oklch(92.2%_0_none))] bg-[var(--oc-surface,#fff)] p-6 sm:p-8 ${FRAME}`,
  split: `mx-auto grid w-full max-w-5xl grid-cols-1 overflow-hidden rounded-[calc(var(--oc-radius,0.25rem)*2)] border border-solid border-[var(--oc-line,oklch(92.2%_0_none))] bg-[var(--oc-surface,#fff)] md:grid-cols-2 ${FRAME}`,
  minimal: `mx-auto w-full max-w-[24rem] ${FRAME}`,
};
const FORM_PANE = 'box-border flex min-w-0 items-center justify-center p-6 sm:p-10 md:p-12';
const FORM_PANE_INNER = 'w-full min-w-0 max-w-[24rem]';
const ASIDE_PANE = 'relative box-border flex min-w-0 flex-col bg-[var(--oc-surface-sunk,oklch(97%_0_none))]';
const ASIDE_PICTURE = 'relative min-h-56 min-w-0 flex-1 overflow-hidden md:min-h-96';
const ASIDE_IMAGE = 'absolute inset-0 block h-full w-full object-cover';
const ASIDE_QUOTE = 'm-0 box-border flex min-w-0 flex-1 flex-col justify-center gap-4 p-6 sm:p-10 md:p-12';
const QUOTE_TEXT = `m-0 text-xl font-medium leading-snug tracking-tight sm:text-2xl ${HEADING_FONT} ${INK}`;
const QUOTE_NAME = `m-0 block text-sm font-medium ${INK}`;
const QUOTE_ROLE = 'm-0 block text-sm text-[var(--oc-ink-muted,oklch(43.9%_0_none))]';
// Outlined, and the same for every other way in: the one filled button is the password's.
const OUTLINE = `m-0 box-border inline-flex min-h-11 w-full max-w-full appearance-none items-center justify-center gap-2.5 rounded-[calc(var(--oc-radius,0.25rem)*1.5)] border border-solid border-[var(--oc-line-strong,oklch(87%_0_none))] bg-[var(--oc-surface,#fff)] px-4 py-2 text-center ${BODY_FONT} text-base font-medium no-underline wrap-break-word ${INK} hover:bg-[var(--oc-surface-sunk,oklch(97%_0_none))] ${FOCUS}`;
const TEXT_LINK = `${INK} underline underline-offset-2 ${FOCUS}`;
const FORGOT = `m-0 min-w-0 max-w-full wrap-break-word text-sm font-medium ${INK} underline underline-offset-2 ${FOCUS}`;
const LIST = 'm-0 grid min-w-0 list-none grid-cols-1 gap-3 p-0';

/** The layout that is drawn: `split` needs something beside the form, else it is the card. */
function drawnLayout(layout: LoginLayout | undefined, aside: LoginAside | undefined): LoginLayout {
  if (layout === 'minimal') return 'minimal';
  if (layout === 'split' && aside && (aside.image || aside.quote)) return 'split';
  return 'card';
}

/**
 * A sign-in screen: the title, the answer to the last attempt, email and password on your server action, then the other
 * ways in. Server component; the fields are the client island `LoginFields`. The root carries `data-layout` with the
 * layout it drew.
 */
export function LoginForm({
  action,
  state = { status: 'idle' },
  layout,
  aside,
  providers = [],
  forgot,
  emailLink,
  signUp,
  returnTo,
  headingLevel = 1,
  id,
  labels,
  LinkComponent: Link = PlainLink,
  ImageComponent: Image = PlainImage,
  className,
}: LoginFormProps) {
  const text = { ...LOGIN_LABELS, ...labels };
  const drawn = drawnLayout(layout, aside);
  const others = providers.filter((provider) => provider.href !== undefined || provider.action !== undefined);
  const hasOthers = emailLink !== undefined || others.length > 0;

  const forgotLink = forgot ? (
    <Link href={forgot.href} className={FORGOT}>
      {forgot.label}
    </Link>
  ) : undefined;

  const below: ReactNode = (
    <>
      {hasOthers ? (
        <div data-others="" className="grid min-w-0 grid-cols-1 gap-4">
          <div className={`m-0 flex min-w-0 items-center gap-3 text-sm text-[var(--oc-ink-muted,oklch(43.9%_0_none))] ${BODY_FONT}`}>
            <span aria-hidden="true" className="h-px min-w-0 flex-1 bg-[var(--oc-line-strong,oklch(87%_0_none))]" />
            <span>{text.or}</span>
            <span aria-hidden="true" className="h-px min-w-0 flex-1 bg-[var(--oc-line-strong,oklch(87%_0_none))]" />
          </div>
          <ul className={LIST}>
            {emailLink ? (
              <li data-email-link="" className="m-0 min-w-0 p-0">
                <Link href={emailLink.href} className={OUTLINE}>
                  <span className="min-w-0">{emailLink.label}</span>
                </Link>
              </li>
            ) : null}
            {others.map((provider) => (
              <li key={provider.id} data-provider={provider.id} className="m-0 min-w-0 p-0">
                {provider.action !== undefined ? (
                  <form action={provider.action} method={typeof provider.action === 'string' ? 'post' : undefined} className="m-0 min-w-0">
                    <input type="hidden" name="provider" value={provider.id} />
                    {returnTo ? <input type="hidden" name="returnTo" value={returnTo} /> : null}
                    <button type="submit" className={OUTLINE}>
                      {provider.icon ? <span aria-hidden="true" className="inline-flex shrink-0 [&>svg]:block">{provider.icon}</span> : null}
                      <span className="min-w-0">{providerText(text, provider)}</span>
                    </button>
                  </form>
                ) : (
                  <Link href={provider.href ?? ''} className={OUTLINE}>
                    {provider.icon ? <span aria-hidden="true" className="inline-flex shrink-0 [&>svg]:block">{provider.icon}</span> : null}
                    <span className="min-w-0">{providerText(text, provider)}</span>
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {signUp ? (
        <p data-sign-up="" className={`m-0 text-center text-sm ${INK}`}>
          <Link href={signUp.href} className={TEXT_LINK}>
            {signUp.label}
          </Link>
        </p>
      ) : null}
    </>
  );

  const fields = (
    <LoginFields
      action={action}
      initial={state}
      labels={text}
      headingLevel={headingLevel}
      showTitle={drawn !== 'minimal'}
      returnTo={returnTo}
      forgot={forgotLink}
    >
      {below}
    </LoginFields>
  );

  let body: ReactNode = fields;
  if (drawn === 'split' && aside) {
    const { image, quote } = aside;
    body = (
      <>
        <div className={FORM_PANE}>
          <div className={FORM_PANE_INNER}>{fields}</div>
        </div>
        <div data-aside="" className={ASIDE_PANE}>
          {image ? (
            <div className={ASIDE_PICTURE}>
              <Image src={image.src} alt={image.alt} width={image.width} height={image.height} className={ASIDE_IMAGE} />
            </div>
          ) : null}
          {quote ? (
            <figure className={ASIDE_QUOTE}>
              <blockquote className="m-0 p-0">
                <p className={QUOTE_TEXT}>{quote.quote}</p>
              </blockquote>
              <figcaption className="m-0 min-w-0">
                <span className={QUOTE_NAME}>{quote.name}</span>
                {quote.role ? <span className={QUOTE_ROLE}>{quote.role}</span> : null}
              </figcaption>
            </figure>
          ) : null}
        </div>
      </>
    );
  }

  return (
    <div id={id} data-layout={drawn} className={[ROOT[drawn], className].filter(Boolean).join(' ')}>
      {body}
    </div>
  );
}
