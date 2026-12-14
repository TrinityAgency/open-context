import { LOOK_SCRIPT } from './sign-in-look';
import { SignInForm } from './sign-in-form';
import { IDLE, type SignInAction, type SignInState } from './sign-in-state';
import { signInLabels, type SignInLabels } from './labels';

export type SignInLayout = 'card' | 'split';

export type SignInProps = {
  /** Which admin this is: the page's heading, the first thing the eye meets. */
  name: string;
  /** The action the form is sent to. It answers with a state, or redirects when the person is in. */
  signIn: SignInAction;
  /** Where the person goes after signing in; sent back to the action as the hidden field `next`. */
  next?: string;
  /** What the page starts with: a reason (`asked`, `ended`, `signed-out`), `not-set-up`, … Default `idle`. */
  state?: SignInState;
  /** One line the owner writes, shown below the form: "No access? Ask Mara." */
  support?: string;
  /** `card` (default) or `split`: the name and the support line on one side, the form on the other. */
  layout?: SignInLayout;
  /** Replaces single words; `SIGN_IN_LABELS_DE` (labels.de.ts) is the German set. */
  labels?: Partial<SignInLabels>;
};

/** The door of the admin. A server component: the page works before the scripts have loaded; only the form is an island. */
export function SignIn({ name, signIn, next, state = IDLE, support, layout = 'card', labels }: SignInProps) {
  const form = <SignInForm signIn={signIn} next={next} initial={state} labels={signInLabels(labels)} />;
  const heading = 'font-adm-heading text-xl leading-7 font-semibold text-adm-ink';
  // The window's height, less the bar of a preview's desk (--adm-bottom) when there is one.
  const height = { minHeight: 'calc(100dvh - var(--adm-bottom, 0px))' };

  if (layout === 'split') {
    return (
      <main id="main" data-layout="split" data-theme="light" suppressHydrationWarning style={height} className="adm grid grid-rows-[auto_1fr_auto] md:grid-cols-2 md:grid-rows-[1fr_auto]">
        <script dangerouslySetInnerHTML={{ __html: LOOK_SCRIPT }} />
        <header className="border-b border-adm-line bg-adm-alt px-6 py-5 md:col-start-1 md:row-start-1 md:border-b-0 md:p-10">
          <h1 className={`${heading} md:text-[28px] md:leading-9`}>{name}</h1>
        </header>
        <div className="grid content-start px-6 py-8 md:col-start-2 md:row-span-2 md:row-start-1 md:content-center md:border-s md:border-adm-line md:p-10">
          <div className="w-full max-w-sm md:mx-auto">{form}</div>
        </div>
        {support ? <p className="border-t border-adm-line bg-adm-alt px-6 py-4 text-xs text-adm-muted md:col-start-1 md:row-start-2 md:px-10 md:py-6">{support}</p> : null}
      </main>
    );
  }
  return (
    <main id="main" data-layout="card" data-theme="light" suppressHydrationWarning style={height} className="adm grid place-items-center bg-adm-alt p-4 md:p-6">
      <script dangerouslySetInnerHTML={{ __html: LOOK_SCRIPT }} />
      <div className="w-full max-w-sm border border-adm-line bg-adm-surface">
        <header className="border-b border-adm-line px-6 py-4">
          <h1 className={heading}>{name}</h1>
        </header>
        <div className="p-6">{form}</div>
        {support ? <p className="border-t border-adm-line bg-adm-alt px-6 py-3 text-xs text-adm-muted">{support}</p> : null}
      </div>
    </main>
  );
}
