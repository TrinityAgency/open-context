/** What the conductor and its one door say. Plain strings with {min} and {max}, so a server can hand them to the browser. */
export type ConductorLabels = {
  overview: string;
  /** The palette's heading over the pages. */
  goTo: string;
  /** A user whose role is none of the admin's roles. */
  noRole: string;

  missingTitle: string;
  missingText: string;
  pageFailed: string;
  panelFailed: string;

  notAvailable: string;
  notAllowed: string;
  signedOut: string;
  pickOne: string;
  pickRecords: string;
  gone: string;
  changed: string;
  checkFields: string;
  nothingChanged: string;
  /** It failed, and the chosen records were looked at again: they are what they were. */
  actionFailed: string;
  /** Some records read differently after it stopped: {names}. Also the summary of the line in the audit trail. */
  stopped: string;
  /** The line in the audit trail when nobody can tell what went through. */
  stoppedUnknown: string;
  /** Said after `stopped`. */
  lookAgain: string;
  /** It failed, and nobody can tell how far it got. */
  outcomeUnknown: string;
  /** Put after the action's own message when the audit trail could not be written. */
  notRecorded: string;

  required: string;
  tooLong: string;
  tooSmall: string;
  tooLarge: string;
  wrongText: string;
  wrongNumber: string;
  wrongMoney: string;
  wrongDate: string;
  wrongDateTime: string;
  wrongEmail: string;
  wrongPhone: string;
  wrongUrl: string;
  wrongOption: string;
  wrongSwitch: string;
};

export const CONDUCTOR_LABELS: ConductorLabels = {
  overview: 'Overview',
  goTo: 'Go to',
  noRole: 'No role',

  missingTitle: 'Page not found',
  missingText: 'There is nothing at this address.',
  pageFailed: 'This page could not be loaded. Try again in a moment.',
  panelFailed: 'This could not be loaded.',

  notAvailable: 'This is not available.',
  notAllowed: 'Your role does not allow this.',
  signedOut: 'You are signed out. Sign in again, then repeat it.',
  pickOne: 'This works on one record at a time.',
  pickRecords: 'Choose at least one record first.',
  gone: 'A chosen record no longer exists. Load the page again.',
  changed: 'This has changed in the meantime. Load the page again and look before you repeat it.',
  checkFields: 'Please check the marked fields.',
  nothingChanged: 'Nothing was changed, so there is nothing to save.',
  actionFailed: 'That did not work. The records are as they were. Try again in a moment.',
  stopped: 'Stopped on the way. This reads differently since then: {names}.',
  stoppedUnknown: 'Stopped on the way. A part of it may have gone through.',
  lookAgain: 'Load the page again and look before you repeat it.',
  outcomeUnknown: 'That stopped on the way, and a part of it may have gone through. Load the page again and look before you repeat it.',
  notRecorded: '(The audit trail could not be written.)',

  required: 'Please fill this in.',
  tooLong: 'At most {max} characters.',
  tooSmall: 'Must be at least {min}.',
  tooLarge: 'Must be at most {max}.',
  wrongText: 'Enter text.',
  wrongNumber: 'Enter a number.',
  wrongMoney: 'Enter an amount without fractions of a cent.',
  wrongDate: 'Enter a date.',
  wrongDateTime: 'Enter a date and a time.',
  wrongEmail: 'Enter an email address, such as name@example.com.',
  wrongPhone: 'Enter a phone number.',
  wrongUrl: 'Enter a web address that starts with https://.',
  wrongOption: 'Choose one of the given options.',
  wrongSwitch: 'Choose yes or no.',
};
