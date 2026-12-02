import { fillLabel } from '@/app/_page-rooms/labels';
import { HOTEL, labelsFor } from '@/content/hotel';
import { text } from '@/content/site';
import { pick, type Localized } from '@/modules/hotel-context';
import { PageIntro } from './PageIntro';

type Row = { term: string; details: string };

/** One titled description list. */
function Rules({ id, title, rows }: { id: string; title: string; rows: Row[] }) {
  return (
    <div className="mt-12">
      <h2 id={id} className="m-0 font-oc-heading text-2xl font-semibold">
        {title}
      </h2>
      <dl className="m-0 mt-4 grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-[minmax(0,14rem)_minmax(0,1fr)]">
        {rows.map((row) => (
          <div key={row.term} className="contents">
            <dt className="m-0 font-semibold text-oc-ink">{row.term}</dt>
            <dd className="m-0 text-oc-ink-body">{row.details}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/**
 * The house rules in one language, from the context's policies: arrival and departure (the check-in window, the
 * check-out time), the stay (cancellation, children, pets, smoking, payment, deposit, the meal plans offered) and every
 * further rule the context lists. Server component.
 */
export function HouseRules({ lang }: { lang: string }) {
  const t = text(lang).houseRules;
  const l = labelsFor(lang).site;
  const h = l.houseRules;
  const { policies } = HOTEL;
  const say = (value: Localized, path: string) => pick(value, lang, `policies.${path}`);
  const { from, until } = policies.checkIn;
  const checkIn = until ? fillLabel(h.fromUntil, { from, until }) : fillLabel(h.from, { time: from });
  const stay: Row[] = [
    { term: h.cancellation, details: say(policies.cancellation, 'cancellation') },
    { term: h.children, details: say(policies.children, 'children') },
    { term: h.pets, details: say(policies.pets, 'pets') },
    { term: h.smoking, details: say(policies.smoking, 'smoking') },
    ...(policies.payment ? [{ term: h.payment, details: say(policies.payment, 'payment') }] : []),
    ...(policies.deposit ? [{ term: h.deposit, details: say(policies.deposit, 'deposit') }] : []),
    { term: h.meals, details: policies.mealPlans.map((plan) => l.mealPlans[plan]).join(', ') },
  ];
  const more = (policies.more ?? []).map((rule, i) => ({ term: say(rule.title, `more[${i}].title`), details: say(rule.text, `more[${i}].text`) }));
  return (
    <main id="main" tabIndex={-1} className="outline-none">
      <PageIntro title={t.title} intro={t.intro} />
      <div className="mx-auto box-border max-w-5xl px-6 pb-16 text-oc-ink wrap-break-word">
        <Rules
          id="arrival"
          title={h.arrival}
          rows={[
            { term: h.checkIn, details: checkIn },
            { term: h.checkOut, details: fillLabel(h.until, { time: policies.checkOut.until }) },
          ]}
        />
        <Rules id="stay" title={h.stay} rows={stay} />
        {more.length ? <Rules id="more" title={h.more} rows={more} /> : null}
      </div>
    </main>
  );
}
