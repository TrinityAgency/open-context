// The legal pages' text, per language: the imprint, the privacy policy and the accessibility statement. Structure and
// placeholders only: the text must come from the site's owner or their counsel; nothing here is legal advice. Every
// `[[…]]` is a placeholder, highlighted on the page until you replace it; once the site has its own URL, `pnpm test`
// and `pnpm build` refuse a placeholder left in any language. Paragraphs are separated by a blank line. A language
// beyond en and de gets its entry here, translated by the owner or counsel. The registration number the context states
// is added to the imprint by the route (src/app/[lang]/imprint/page.tsx).
import type { AccessibilityContent } from '../app/_page-legal-accessibility/legal-document';
import type { ImprintContent } from '../app/_page-legal-imprint/legal-document';
import type { PrivacyContent } from '../app/_page-legal-privacy/legal-document';
import type { PageMeta } from './text';

export type LegalText = {
  imprint: { meta: PageMeta; content: ImprintContent };
  privacy: { meta: PageMeta; content: PrivacyContent };
  accessibility: { meta: PageMeta; content: AccessibilityContent };
};

export const LEGAL_TEXT: Record<string, LegalText> = {
  en: {
    imprint: {
      meta: {
        title: 'Imprint',
        description: 'Who provides this website, and how to reach them.',
      },
      content: {
        title: 'Imprint',
        groups: [
          {
            title: 'Provider',
            entries: [
              {
                label: 'Name and legal form',
                value: '[[Company name and legal form]]',
              },
              {
                label: 'Address',
                value: '[[Street and number, postcode and city, country]]',
              },
              {
                label: 'Represented by',
                value: '[[Managing directors or owner]]',
              },
            ],
          },
          {
            title: 'Contact',
            entries: [
              {
                label: 'Email',
                value: '[[Email address]]',
              },
              {
                label: 'Phone',
                value: '[[Phone number]]',
              },
            ],
          },
          {
            title: 'Register and tax',
            entries: [
              {
                label: 'Register court and number',
                value: '[[Register court, register number]]',
              },
              {
                label: 'Firmenbuch court and number (Austria)',
                value: '[[Firmenbuch court, Firmenbuch number]]',
              },
              {
                label: 'VAT ID',
                value: '[[VAT identification number]]',
              },
              {
                label: 'UID number (Austria)',
                value: '[[UID number]]',
              },
            ],
            note: 'Keep the lines that apply to your company: register court and VAT ID in Germany, Firmenbuch and UID number in Austria.',
          },
          {
            title: 'Supervision and profession',
            entries: [
              {
                label: 'Supervisory authority',
                value: '[[Authority, if your business needs a licence]]',
              },
              {
                label: 'Professional title and chamber',
                value: '[[Title, country where it was awarded, chamber]]',
              },
              {
                label: 'Professional rules',
                value: '[[Name of the rules and where to read them]]',
              },
            ],
          },
          {
            title: 'Responsible for the content (§ 18 Abs. 2 MStV)',
            entries: [
              {
                label: 'Name and address',
                value: '[[Name and address of the responsible person]]',
              },
            ],
          },
          {
            title: 'Austria only',
            entries: [
              {
                label: 'Business purpose',
                value: '[[Business purpose]]',
              },
              {
                label: 'Disclosure under § 25 MedienG',
                value: '[[Owner of the medium, purpose and line of the website]]',
              },
            ],
          },
          {
            title: 'Consumer dispute resolution',
            entries: [
              {
                label: 'Participation',
                value: '[[Whether you take part in dispute resolution before a consumer arbitration board]]',
              },
            ],
          },
        ],
      },
    },
    privacy: {
      meta: {
        title: 'Privacy policy',
        description: 'How Sample Bay Hotel handles personal data on this website.',
      },
      content: {
        title: 'Privacy policy',
        updatedAt: '2026-03-01',
        intro: 'This policy explains which personal data [[Sample Bay Hotel]] processes when you use this website, why, and what rights you have.',
        sections: [
          {
            id: 'controller',
            title: 'Who is responsible',
            summary: 'The controller is [[Sample Bay Hotel]].',
            body: 'Controller: [[Company name and legal form]], [[Street and number]], [[Postcode and city]], [[Country]].\n\nEmail: [[Email address]]. Phone: [[Phone number]].\n\nData protection officer: [[Name and contact, or "none appointed"]].',
          },
          {
            id: 'server-logs',
            title: 'When you visit this website',
            summary: 'Our host records technical data for [[retention period]] to keep the site running and secure.',
            body: 'Each visit is logged by [[Hosting provider]]: [[the data logged, e.g. IP address, date and time, page, browser]].\n\nPurpose and legal basis: [[purpose and legal basis]]. Retention: [[retention period]].',
          },
          {
            id: 'contact',
            title: 'When you contact us',
            summary: 'We use what you send us only to answer you.',
            body: 'When you write to us, we process [[the data you send, e.g. name, email address, message]] to answer your request.\n\nLegal basis: [[legal basis]]. Retention: [[retention period]].',
          },
          {
            id: 'booking',
            title: 'When you book a stay',
            summary: 'Your dates and guests go to our booking engine only when you send the search.',
            body: 'The stay search on this site sends your dates and the number of guests to [[Booking engine provider]] when you press its button, and you continue there. Nothing is sent before.\n\nWhat the booking engine processes, and why: [[data, purpose and legal basis]]. Its own privacy notice: [[link or where to find it]].',
          },
          {
            id: 'cookies',
            title: 'Cookies and external media',
            summary: 'Nothing that loads from another host runs before you agree.',
            body: 'We store your choice in a cookie named [[cookie name]] for [[duration]].\n\nExternal media (e.g. [[maps, videos]]) load only after you allow them: [[providers and what they receive]].',
          },
          {
            id: 'rights',
            title: 'Your rights',
            body: 'You have the right to [[list of rights under the applicable law]].\n\nYou can complain to a supervisory authority: [[authority and contact]].',
          },
          {
            id: 'changes',
            title: 'Changes to this policy',
            body: 'We update this policy when [[when it changes]]. The date at the top shows the current version.',
          },
        ],
      },
    },
    accessibility: {
      meta: {
        title: 'Accessibility statement',
        description: 'How accessible this website is, what does not yet work for everyone, and how to tell us.',
      },
      content: {
        title: 'Accessibility statement',
        updated: '[[date of this statement]]',
        status: 'partial',
        standard: '[[WCAG 2.1 level AA and EN 301 549]]',
        assessment: {
          date: '[[date of the assessment]]',
          method: 'This statement was prepared by [[a self-assessment, or an assessment by a named third party]], using [[the method, e.g. automated checks and a review with a keyboard and a screen reader]].',
        },
        limitations: [
          {
            part: 'Booking engine',
            text: 'The booking pages are run by [[provider]]: [[what does not yet conform there]].',
          },
          {
            part: 'Map',
            text: 'The embedded map is run by [[provider]]: [[what does not yet conform]]. The address is also written as text.',
          },
          {
            part: 'Payment',
            text: 'Payment runs on the pages of [[provider]]: [[what does not yet conform there]].',
          },
          {
            part: '[[Another part of the site]]',
            text: '[[What does not yet conform, and when it will]].',
          },
        ],
        alternatives: [
          '[[Another way to get the same service, e.g. by phone or email]].',
        ],
        feedback: {
          email: '[[Email address]]',
          phone: '[[Phone number]]',
          response: '[[within how many working days]]',
        },
        enforcement: 'If our answer does not satisfy you, you can turn to [[the enforcement body responsible for this website and how to reach it]].',
      },
    },
  },
  de: {
    imprint: {
      meta: {
        title: 'Impressum',
        description: 'Wer diese Website anbietet und wie Sie uns erreichen.',
      },
      content: {
        title: 'Impressum',
        groups: [
          {
            title: 'Anbieter',
            entries: [
              {
                label: 'Name und Rechtsform',
                value: '[[Firma und Rechtsform]]',
              },
              {
                label: 'Anschrift',
                value: '[[Straße und Hausnummer, PLZ und Ort, Land]]',
              },
              {
                label: 'Vertreten durch',
                value: '[[Geschäftsführung oder Inhaber]]',
              },
            ],
          },
          {
            title: 'Kontakt',
            entries: [
              {
                label: 'E-Mail',
                value: '[[E-Mail-Adresse]]',
              },
              {
                label: 'Telefon',
                value: '[[Telefonnummer]]',
              },
            ],
          },
          {
            title: 'Register und Steuern',
            entries: [
              {
                label: 'Registergericht und Registernummer',
                value: '[[Registergericht, Registernummer]]',
              },
              {
                label: 'Firmenbuchgericht und Firmenbuchnummer (Österreich)',
                value: '[[Firmenbuchgericht, Firmenbuchnummer]]',
              },
              {
                label: 'Umsatzsteuer-Identifikationsnummer',
                value: '[[USt-IdNr.]]',
              },
              {
                label: 'UID-Nummer (Österreich)',
                value: '[[UID-Nummer]]',
              },
            ],
            note: 'Behalten Sie die Zeilen, die für Ihr Unternehmen gelten: Registergericht und USt-IdNr. in Deutschland, Firmenbuch und UID-Nummer in Österreich.',
          },
          {
            title: 'Aufsicht und Beruf',
            entries: [
              {
                label: 'Aufsichtsbehörde',
                value: '[[Behörde, falls Ihr Gewerbe eine Erlaubnis braucht]]',
              },
              {
                label: 'Berufsbezeichnung und Kammer',
                value: '[[Bezeichnung, verleihender Staat, Kammer]]',
              },
              {
                label: 'Berufsrechtliche Regelungen',
                value: '[[Bezeichnung der Regelungen und wo sie zu lesen sind]]',
              },
            ],
          },
          {
            title: 'Verantwortlich für den Inhalt (§ 18 Abs. 2 MStV)',
            entries: [
              {
                label: 'Name und Anschrift',
                value: '[[Name und Anschrift der verantwortlichen Person]]',
              },
            ],
          },
          {
            title: 'Nur Österreich',
            entries: [
              {
                label: 'Unternehmensgegenstand',
                value: '[[Unternehmensgegenstand]]',
              },
              {
                label: 'Offenlegung nach § 25 MedienG',
                value: '[[Medieninhaber, Zweck und Blattlinie der Website]]',
              },
            ],
          },
          {
            title: 'Verbraucherstreitbeilegung',
            entries: [
              {
                label: 'Teilnahme',
                value: '[[Ob Sie an Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teilnehmen]]',
              },
            ],
          },
        ],
      },
    },
    privacy: {
      meta: {
        title: 'Datenschutzerklärung',
        description: 'Wie die Sample Bay Hotel personenbezogene Daten auf dieser Website verarbeitet.',
      },
      content: {
        title: 'Datenschutzerklärung',
        updatedAt: '2026-03-01',
        intro: 'Diese Erklärung beschreibt, welche personenbezogenen Daten das [[Sample Bay Hotel]] verarbeitet, wenn Sie diese Website nutzen, wozu, und welche Rechte Sie haben.',
        sections: [
          {
            id: 'controller',
            title: 'Verantwortliche Stelle',
            summary: 'Verantwortlich ist das [[Sample Bay Hotel]].',
            body: 'Verantwortlich: [[Firma und Rechtsform]], [[Straße und Hausnummer]], [[PLZ und Ort]], [[Land]].\n\nE-Mail: [[E-Mail-Adresse]]. Telefon: [[Telefonnummer]].\n\nDatenschutzbeauftragte Person: [[Name und Kontakt, oder „nicht bestellt“]].',
          },
          {
            id: 'server-logs',
            title: 'Beim Besuch dieser Website',
            summary: 'Unser Hoster speichert technische Daten für [[Speicherdauer]], damit die Website läuft und sicher bleibt.',
            body: 'Jeder Aufruf wird von [[Hosting-Anbieter]] protokolliert: [[die protokollierten Daten, z. B. IP-Adresse, Datum und Uhrzeit, Seite, Browser]].\n\nZweck und Rechtsgrundlage: [[Zweck und Rechtsgrundlage]]. Speicherdauer: [[Speicherdauer]].',
          },
          {
            id: 'contact',
            title: 'Wenn Sie uns schreiben',
            summary: 'Was Sie uns senden, nutzen wir nur für die Antwort.',
            body: 'Wenn Sie uns schreiben, verarbeiten wir [[die gesendeten Daten, z. B. Name, E-Mail-Adresse, Nachricht]], um Ihre Anfrage zu beantworten.\n\nRechtsgrundlage: [[Rechtsgrundlage]]. Speicherdauer: [[Speicherdauer]].',
          },
          {
            id: 'booking',
            title: 'Wenn Sie einen Aufenthalt buchen',
            summary: 'Ihre Daten und die Zahl der Gäste gehen erst an unsere Online-Buchung, wenn Sie die Suche abschicken.',
            body: 'Die Aufenthaltssuche dieser Website sendet Ihre Reisedaten und die Zahl der Gäste an [[Anbieter der Online-Buchung]], wenn Sie ihren Knopf drücken, und Sie buchen dort weiter. Vorher wird nichts gesendet.\n\nWas die Online-Buchung verarbeitet und wozu: [[Daten, Zweck und Rechtsgrundlage]]. Ihre eigene Datenschutzerklärung: [[Link oder Fundstelle]].',
          },
          {
            id: 'cookies',
            title: 'Cookies und externe Medien',
            summary: 'Nichts, was von einem anderen Server lädt, läuft vor Ihrer Zustimmung.',
            body: 'Ihre Auswahl speichern wir im Cookie [[Cookie-Name]] für [[Dauer]].\n\nExterne Medien (z. B. [[Karten, Videos]]) laden erst nach Ihrer Zustimmung: [[Anbieter und was sie erhalten]].',
          },
          {
            id: 'rights',
            title: 'Ihre Rechte',
            body: 'Sie haben das Recht auf [[Liste der Rechte nach anwendbarem Recht]].\n\nSie können sich bei einer Aufsichtsbehörde beschweren: [[Behörde und Kontakt]].',
          },
          {
            id: 'changes',
            title: 'Änderungen dieser Erklärung',
            body: 'Wir passen diese Erklärung an, wenn [[wann sie sich ändert]]. Das Datum oben zeigt den aktuellen Stand.',
          },
        ],
      },
    },
    accessibility: {
      meta: {
        title: 'Erklärung zur Barrierefreiheit',
        description: 'Wie barrierefrei diese Website ist, was noch nicht für alle funktioniert und wie Sie es uns sagen.',
      },
      content: {
        title: 'Erklärung zur Barrierefreiheit',
        updated: '[[Datum dieser Erklärung]]',
        status: 'partial',
        standard: '[[WCAG 2.1 Stufe AA und EN 301 549]]',
        assessment: {
          date: '[[Datum der Prüfung]]',
          method: 'Diese Erklärung beruht auf [[einer Selbstbewertung oder einer Prüfung durch einen benannten Dritten]], mit [[der Methode, z. B. automatischen Prüfungen und einer Durchsicht mit Tastatur und Screenreader]].',
        },
        limitations: [
          {
            part: 'Buchungssystem',
            text: 'Die Buchungsseiten betreibt [[Anbieter]]: [[was dort noch nicht vereinbar ist]].',
          },
          {
            part: 'Karte',
            text: 'Die eingebettete Karte betreibt [[Anbieter]]: [[was noch nicht vereinbar ist]]. Die Adresse steht auch als Text da.',
          },
          {
            part: 'Zahlung',
            text: 'Die Zahlung läuft auf den Seiten von [[Anbieter]]: [[was dort noch nicht vereinbar ist]].',
          },
          {
            part: '[[Ein weiterer Teil der Website]]',
            text: '[[Was noch nicht vereinbar ist, und bis wann es das wird]].',
          },
        ],
        alternatives: [
          '[[Ein anderer Weg zur selben Leistung, z. B. per Telefon oder E-Mail]].',
        ],
        feedback: {
          email: '[[E-Mail-Adresse]]',
          phone: '[[Telefonnummer]]',
          response: '[[binnen wie vieler Werktage]]',
        },
        enforcement: 'Stellt Sie unsere Antwort nicht zufrieden, wenden Sie sich an [[die für diese Website zuständige Durchsetzungsstelle und wie sie erreichbar ist]].',
      },
    },
  },
};
