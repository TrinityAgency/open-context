// The page's sample content, in English and German. Replace it with your own; keep the shapes.
import type { CtaContent } from './_sections/cta/cta-section';
import type { Service } from './services';

/** The page's language: picks the text below. Set it to 'de' for the German set (and `lang` in your root layout). */
export const LOCALE = 'en' as 'en' | 'de';

/** Your site's absolute URL: the breadcrumbs' data and each service page's canonical URL. */
export const SITE_URL = 'https://example.com';

/** Where this folder is served: app/page-services → /page-services. Rename the folder and set this to match. */
export const SERVICES_BASE = '/page-services';

/** The overview's title and description (each service page takes its own title and summary). */
export const META: Record<'en' | 'de', { title: string; description: string }> = {
  en: {
    title: 'Services – Samplework Inc.',
    description: 'Planning, consulting and support from Samplework Inc.: what each service holds and how it runs.',
  },
  de: {
    title: 'Leistungen – Beispielwerk GmbH',
    description: 'Planung, Beratung und Betreuung von der Beispielwerk GmbH: was jede Leistung umfasst und wie sie abläuft.',
  },
};

export type ServicesContent = {
  /** The overview's `h1`, and the breadcrumb between Home and a service. */
  title: string;
  intro?: string;
  /** In the order of the overview's cards and of the previous and next links. */
  services: Service[];
  /** The call to action at the end of every service page. */
  cta?: CtaContent;
};

// A sample picture as inline SVG, so nothing loads from another host. Replace it with your own file.
// Greys are black at an opacity: the kit allows no colour literal.
const g = (opacity: number) => `fill="black" fill-opacity="${opacity}"`;
const svg = (viewBox: string, body: string) =>
  'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}">${body}</svg>`);
const TABLE = svg(
  '0 0 1200 630',
  `<rect width="1200" height="630" ${g(0.08)}/><rect x="180" y="300" width="840" height="40" ${g(0.4)}/><rect x="240" y="340" width="40" height="200" ${g(0.3)}/><rect x="920" y="340" width="40" height="200" ${g(0.3)}/><circle cx="420" cy="220" r="60" ${g(0.25)}/><circle cx="780" cy="220" r="60" ${g(0.25)}/>`,
);

export const CONTENT: Record<'en' | 'de', ServicesContent> = {
  en: {
    title: 'Services',
    intro: 'Three ways Samplework Inc. works with you, from the first plan to the years after launch.',
    services: [
      {
        id: 'planning',
        title: 'Planning',
        summary: 'A plan with a timeline, a budget and the people you will talk to.',
        lead: 'Before anything is built, we agree on what it is for, what it may cost and when it is done.',
        body: [
          'Planning starts with a workshop of half a day. We write down the goals, the open questions and the risks.',
          'You get the plan as a short document within a week, and we change it until it is right.',
        ],
        details: [
          {
            title: 'What the workshop needs from you',
            body: ['An hour of preparation and the people who decide. Nothing has to be written down beforehand.'],
          },
        ],
      },
      {
        id: 'consulting',
        title: 'Consulting',
        summary: 'Advice on one question, from an hour on the phone to a review of a whole project.',
        lead: 'When a decision is hard, a second opinion from someone who has made it before saves weeks.',
        body: [
          'We look at your question, ask what we need to know and give a clear answer, with the reasons behind it.',
          'Consulting is booked by the hour or as a fixed review. You decide what to do with the advice.',
        ],
        details: [
          {
            title: 'How a review runs',
            body: ['We read what exists, talk to the people involved and write down what we found.', 'A review takes two to four weeks.'],
          },
          {
            title: 'What it costs',
            body: ['An hour costs the same for every question. A review gets a fixed price before it starts.'],
          },
        ],
        offers: {
          title: 'What consulting covers',
          items: ['A call of an hour on one question', 'A written review of a project', 'A workshop for your team'],
        },
        image: { src: TABLE, alt: 'Two people at a table, talking', width: 1200, height: 630 },
      },
      {
        id: 'support',
        title: 'Support',
        summary: 'Help after launch: updates, questions and small changes, for as long as you need it.',
        lead: 'Launch is not the end: support keeps what we built running and up to date.',
        body: ['Support is a monthly agreement. You write to us when something comes up, and we answer the same day.'],
      },
    ],
    cta: {
      title: 'Talk to us about your project',
      text: 'Tell us what you are planning, and we will tell you which service fits.',
      ctas: [{ href: 'mailto:hello@example.com', label: 'Write to us', variant: 'primary' }],
    },
  },
  de: {
    title: 'Leistungen',
    intro: 'Drei Wege, wie die Beispielwerk GmbH mit Ihnen arbeitet, vom ersten Plan bis in die Jahre nach dem Start.',
    services: [
      {
        id: 'planning',
        title: 'Planung',
        summary: 'Ein Plan mit Zeitrahmen, Budget und festen Ansprechpartnern.',
        lead: 'Bevor etwas entsteht, klären wir, wofür es da ist, was es kosten darf und wann es fertig ist.',
        body: [
          'Die Planung beginnt mit einem halbtägigen Workshop. Wir halten Ziele, offene Fragen und Risiken fest.',
          'Den Plan erhalten Sie innerhalb einer Woche als kurzes Dokument, und wir ändern ihn, bis er stimmt.',
        ],
        details: [
          {
            title: 'Was der Workshop von Ihnen braucht',
            body: ['Eine Stunde Vorbereitung und die Menschen, die entscheiden. Vorab muss nichts aufgeschrieben sein.'],
          },
        ],
      },
      {
        id: 'consulting',
        title: 'Beratung',
        summary: 'Rat zu einer Frage, von einer Stunde am Telefon bis zur Prüfung eines ganzen Projekts.',
        lead: 'Wenn eine Entscheidung schwerfällt, spart eine zweite Meinung von jemandem, der sie schon getroffen hat, Wochen.',
        body: [
          'Wir sehen uns Ihre Frage an, fragen nach, was wir wissen müssen, und geben eine klare Antwort mit Begründung.',
          'Beratung buchen Sie stundenweise oder als feste Prüfung. Was Sie mit dem Rat tun, entscheiden Sie.',
        ],
        details: [
          {
            title: 'Wie eine Prüfung abläuft',
            body: ['Wir lesen, was es gibt, sprechen mit den Beteiligten und schreiben auf, was wir gefunden haben.', 'Eine Prüfung dauert zwei bis vier Wochen.'],
          },
          {
            title: 'Was sie kostet',
            body: ['Eine Stunde kostet für jede Frage gleich viel. Eine Prüfung hat einen festen Preis, bevor sie beginnt.'],
          },
        ],
        offers: {
          title: 'Was die Beratung umfasst',
          items: ['Ein einstündiges Gespräch zu einer Frage', 'Eine schriftliche Prüfung eines Projekts', 'Ein Workshop für Ihr Team'],
        },
        image: { src: TABLE, alt: 'Zwei Menschen an einem Tisch im Gespräch', width: 1200, height: 630 },
      },
      {
        id: 'support',
        title: 'Betreuung',
        summary: 'Hilfe nach dem Start: Updates, Fragen und kleine Änderungen, so lange Sie sie brauchen.',
        lead: 'Der Start ist nicht das Ende: Die Betreuung hält am Laufen, was wir gebaut haben.',
        body: ['Die Betreuung ist eine monatliche Vereinbarung. Sie schreiben uns, wenn etwas ansteht, und wir antworten am selben Tag.'],
      },
    ],
    cta: {
      title: 'Sprechen Sie mit uns über Ihr Projekt',
      text: 'Erzählen Sie uns, was Sie planen, und wir sagen Ihnen, welche Leistung passt.',
      ctas: [{ href: 'mailto:hallo@example.com', label: 'Schreiben Sie uns', variant: 'primary' }],
    },
  },
};
