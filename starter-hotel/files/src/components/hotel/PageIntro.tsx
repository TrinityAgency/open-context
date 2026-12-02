/** A page's own `h1` and the line under it, above its sections. */
export function PageIntro({ title, intro }: { title: string; intro: string }) {
  return (
    <div className="mx-auto box-border max-w-5xl px-6 pt-16 text-oc-ink wrap-break-word">
      <h1 className="m-0 font-oc-heading text-4xl font-semibold tracking-tight sm:text-5xl">{title}</h1>
      <p className="m-0 mt-5 max-w-2xl text-lg text-oc-ink-body">{intro}</p>
    </div>
  );
}
