# Accessibility Statement Page

> Structure and placeholders only. The statement is the site owner's: whether the site conforms is their word, made
> after an assessment, never the result of an automated test. Nothing here is legal advice.

An accessibility statement page for a Next app: the title, the date of the last update, then one titled part each for
the conformance status, how the statement was prepared, the known limitations (third-party parts named), other ways
to reach the service, feedback and contact with the response time, and the enforcement procedure. The structure
follows the model accessibility statement used in the EU; sites that sell a service there (a hotel's booking among
them) are asked for one. Every `[[…]]` in the text is a placeholder, highlighted on the page until it is replaced. It
installs as a route folder at `app/page-legal-accessibility` (served at `/page-legal-accessibility`); rename the folder
for another path, e.g. `app/accessibility`. Everything is a server component, so the page ships no JavaScript of its
own.

## What to fill in

1. **Assess the site first**, yourself or with someone who audits sites, against the standard you name. Automated
   checks find some barriers, not all: a statement of full conformance needs the whole assessment behind it.
2. Put the result into `content.ts`:
   - `status`: `'full'`, `'partial'` or `'none'`. Each has its own sentence (labels `statusFull`, `statusPartial`,
     `statusNone`); `partial` points at the limitations.
   - `standard`: the standard the status refers to, e.g. `WCAG 2.1 level AA and EN 301 549`.
   - `assessment`: its date (`YYYY-MM-DD`) and how it was done.
   - `limitations`: one entry per part that does not yet conform, `{ part, text }`. Name third-party parts as such: a
     booking engine, an embedded map, payment pages. Say what does not work and, where you can, when it will.
   - `alternatives`: other ways to get the same service (by phone, by email).
   - `feedback`: an email address, a phone number or both, and how soon you answer (`response`).
   - `enforcement`: the body a visitor can turn to when your answer does not satisfy them, and how to reach it.
   - `updated`: the date of this version.
3. Replace every `[[…]]`. A placeholder left in the text stays visibly highlighted and is announced as
   "Placeholder:" to screen readers; a contact that is still a placeholder is shown marked, not as a link.
4. Pick the language: `LOCALE` in `content.ts` is `'en'` (the default) or `'de'` (the German sample and labels). Set
   `lang` on `<html>` in your root layout to match.

A date is `YYYY-MM-DD` or a whole `[[…]]` placeholder; anything else stops the build with a `RangeError` naming it.
Two more faults stop the build, naming themselves: a status of `partial` or `none` without a single limitation (the
sentence would point at a list that is not there), and `feedback` with neither an email nor a phone (a visitor would
have no way to report a barrier). The sample's two dates are placeholders too, so the guard below catches a date you
forgot.
`body`-like texts (`method`, `enforcement`) are plain text with a blank line between paragraphs.

## Usage

The page body is `AccessibilityPage({ locale })` in `legal-document.tsx`; `page.tsx` only renders it with `LOCALE`.
`AccessibilityDocument({ content, labels, locale })` is the view: a site that serves several languages renders it
once per language with its own content and labels.

```tsx
import { AccessibilityDocument } from '@/app/page-legal-accessibility/legal-document';
import { ACCESSIBILITY_LABELS_DE } from '@/app/page-legal-accessibility/labels.de';

<main id="main" tabIndex={-1}>
  <AccessibilityDocument content={statementDe} labels={ACCESSIBILITY_LABELS_DE} locale="de" />
</main>
```

`@/` is your project's own import alias (the project root, or `src/`); adjust the path to where the files landed.

## The placeholder guard

A placeholder is `[[`, one or more characters that are not `[`, `]` or a line break, then `]]`. Anything else (an
unclosed `[[`, a lone `]]`, an empty `[[]]`, a marker across a line break) shows as plain text, with no character
lost. `placeholders.ts` exports `hasPlaceholders(value)`, which finds a marker anywhere in your content: use it in a
test, so a release with a placeholder left in the statement fails.

```ts
import { CONTENT } from '@/app/page-legal-accessibility/content';
import { hasPlaceholders } from '@/app/page-legal-accessibility/placeholders';

expect(hasPlaceholders(CONTENT)).toBe(false);
```

`legal-text.tsx` and `placeholders.ts` are the same files as in the privacy and imprint pages: each page holds its own
copy, so it installs alone.

## Props

`AccessibilityDocument`:

| Prop | Type | Default | |
|---|---|---|---|
| `content` | `AccessibilityContent` | | `{ title, updated, status, standard, assessment: { date, method }, limitations: { part, text }[], alternatives, feedback: { email?, phone?, response }, enforcement }` |
| `labels` | `Partial<AccessibilityLabels>` | English | see below |
| `locale` | `string` | `'en'` | the locale the dates are written in |

## Labels

Every fixed string is a label (`labels.ts`): the headings of the parts, the three status sentences (`{standard}` is
filled in), the assessment's and the contacts' terms, the feedback intro and the screen-reader prefix of a
placeholder. `LOCALE` picks the English or German set; pass any other set to `labels`.

## Brand

The page reads these design tokens (CSS custom properties of the Open Context token contract, version 1). Unset, each
falls back to the neutral value in brackets, so the page keeps its neutral look with no design system loaded.

| Token | Used for | Without a design system |
|---|---|---|
| `--oc-ink` | the title, the headings, the status sentence's placeholders, a limitation's part, the links | `oklch(20.5% 0 none)` |
| `--oc-ink-body` | the text | `oklch(37.1% 0 none)` |
| `--oc-ink-muted` | the date, the terms, a link under the pointer | `oklch(43.9% 0 none)` |
| `--oc-line` | a placeholder's highlight | `oklch(92.2% 0 none)` |
| `--oc-focus` | the focus ring | `oklch(20.5% 0 none)` |
| `--oc-radius` | a placeholder's and a focused link's corners | `0.25rem` |
| `--oc-font-heading` | the title and the headings | the page's font |

To set them from a claude.ai design system, use the `design-tokens` template and the `design-system-seed` skill; by
hand, declare them once in your global stylesheet, e.g. `:root { --oc-ink: #1d2433; }`.

## Keyboard and screen readers

One `h1` in `main`; each part is a region named by its heading, so a screen reader can jump between them. The date is
a `time` element; a placeholder is a `mark` announced with "Placeholder:" first. The contacts are plain `mailto:` and
`tel:` links.

## Client islands

None.

## Notes

- The page states; it does not test. Keep the statement true as the site changes: a new third-party part is a new
  limitation until it is assessed.
- No country's law is named in the page or its labels: the enforcement body and any legal reference are the owner's
  text, in `content.ts`.
