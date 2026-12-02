// `{standard}` is replaced by the content's standard.
export type AccessibilityLabels = {
  /** Read by screen readers before each placeholder. */
  placeholder: string;
  /** Before the date of the last update. */
  updated: string;
  /** The headings of the statement's parts. */
  status: string;
  assessment: string;
  limitations: string;
  alternatives: string;
  feedback: string;
  enforcement: string;
  /** The conformance sentence for each status: the owner's word, never a test's. */
  statusFull: string;
  statusPartial: string;
  statusNone: string;
  /** The assessment's two facts. */
  assessedOn: string;
  method: string;
  /** Before the feedback contacts. */
  feedbackIntro: string;
  email: string;
  phone: string;
  /** The answer's time, before the content's `feedback.response`. */
  response: string;
};

export const ACCESSIBILITY_LABELS: AccessibilityLabels = {
  placeholder: 'Placeholder:',
  updated: 'Last updated',
  status: 'Conformance status',
  assessment: 'How this statement was prepared',
  limitations: 'Known limitations',
  alternatives: 'Other ways to reach us',
  feedback: 'Feedback and contact',
  enforcement: 'Enforcement',
  statusFull: 'This website fully conforms to {standard}.',
  statusPartial: 'This website partially conforms to {standard}: the parts listed under “Known limitations” do not yet conform.',
  statusNone: 'This website does not yet conform to {standard}.',
  assessedOn: 'Assessed on',
  method: 'Method',
  feedbackIntro: 'If something on this website is hard to use for you, or you need its content in another form, tell us:',
  email: 'Email',
  phone: 'Phone',
  response: 'We answer',
};
