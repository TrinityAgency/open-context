// Structure and placeholders only. The statement is the site owner's: whether the site conforms is their word, after
// an assessment, never a test's. Nothing here is legal advice.
//
// The structure follows the model accessibility statement used in the EU: the conformance status, the parts that do
// not yet conform, how the statement was prepared, feedback and contact, and the enforcement procedure. Every `[[…]]`
// is a placeholder: the page highlights it until you replace it. Paragraphs are separated by a blank line.
import type { AccessibilityContent } from './legal-document';

/** The page's language: picks the text, the labels and the date format. Set `lang` in your root layout to match. */
export const LOCALE = 'en' as 'en' | 'de';

export const META: Record<'en' | 'de', { title: string; description: string }> = {
  en: {
    title: 'Accessibility statement – Samplework Inc.',
    description: 'How accessible this website is, what does not yet work for everyone, and how to tell us.',
  },
  de: {
    title: 'Erklärung zur Barrierefreiheit – Beispielwerk GmbH',
    description: 'Wie barrierefrei diese Website ist, was noch nicht für alle funktioniert und wie Sie es uns sagen.',
  },
};

export const CONTENT: Record<'en' | 'de', AccessibilityContent> = {
  en: {
    title: 'Accessibility statement',
    updated: '[[date of this statement]]',
    status: 'partial',
    standard: '[[WCAG 2.1 level AA and EN 301 549]]',
    assessment: {
      date: '[[date of the assessment]]',
      method: 'This statement was prepared by [[a self-assessment, or an assessment by a named third party]], using [[the method, e.g. automated checks and a review with a keyboard and a screen reader]].',
    },
    limitations: [
      { part: 'Booking engine', text: 'The booking pages are run by [[provider]]: [[what does not yet conform there]].' },
      { part: 'Map', text: 'The embedded map is run by [[provider]]: [[what does not yet conform]]. The address is also written as text.' },
      { part: 'Payment', text: 'Payment runs on the pages of [[provider]]: [[what does not yet conform there]].' },
      { part: '[[Another part of the site]]', text: '[[What does not yet conform, and when it will]].' },
    ],
    alternatives: ['[[Another way to get the same service, e.g. by phone or email]].'],
    feedback: { email: '[[Email address]]', phone: '[[Phone number]]', response: '[[within how many working days]]' },
    enforcement:
      'If our answer does not satisfy you, you can turn to [[the enforcement body responsible for this website and how to reach it]].',
  },
  de: {
    title: 'Erklärung zur Barrierefreiheit',
    updated: '[[Datum dieser Erklärung]]',
    status: 'partial',
    standard: '[[WCAG 2.1 Stufe AA und EN 301 549]]',
    assessment: {
      date: '[[Datum der Prüfung]]',
      method: 'Diese Erklärung beruht auf [[einer Selbstbewertung oder einer Prüfung durch einen benannten Dritten]], mit [[der Methode, z. B. automatischen Prüfungen und einer Durchsicht mit Tastatur und Screenreader]].',
    },
    limitations: [
      { part: 'Buchungssystem', text: 'Die Buchungsseiten betreibt [[Anbieter]]: [[was dort noch nicht vereinbar ist]].' },
      { part: 'Karte', text: 'Die eingebettete Karte betreibt [[Anbieter]]: [[was noch nicht vereinbar ist]]. Die Adresse steht auch als Text da.' },
      { part: 'Zahlung', text: 'Die Zahlung läuft auf den Seiten von [[Anbieter]]: [[was dort noch nicht vereinbar ist]].' },
      { part: '[[Ein weiterer Teil der Website]]', text: '[[Was noch nicht vereinbar ist, und bis wann es das wird]].' },
    ],
    alternatives: ['[[Ein anderer Weg zur selben Leistung, z. B. per Telefon oder E-Mail]].'],
    feedback: { email: '[[E-Mail-Adresse]]', phone: '[[Telefonnummer]]', response: '[[binnen wie vieler Werktage]]' },
    enforcement: 'Stellt Sie unsere Antwort nicht zufrieden, wenden Sie sich an [[die für diese Website zuständige Durchsetzungsstelle und wie sie erreichbar ist]].',
  },
};
