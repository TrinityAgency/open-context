/** Every text the calendar module shows. Pass `labels` to `calendar()` to replace single ones; labels.de.ts is the German set. */
export type CalendarLabels = {
  title: string;
  group: string;
  text: string;

  permRead: string;
  permCreate: string;
  permAnswer: string;
  permMove: string;
  permEdit: string;
  permCancel: string;
  permClose: string;

  one: string;
  many: string;

  fieldCustomer: string;
  fieldCustomerId: string;
  fieldPhone: string;
  fieldEmail: string;
  fieldAddress: string;
  fieldArea: string;
  fieldService: string;
  /** Whose appointment it is: the columns of a day and the filter of a week. Name it as your house does ("Technician"). */
  fieldPerson: string;
  fieldStart: string;
  fieldEnd: string;
  fieldBefore: string;
  fieldAfter: string;
  fieldStatus: string;
  fieldUntil: string;
  fieldCancelledBy: string;
  unitMinutes: string;
  helpPhone: string;
  helpArea: string;
  helpAddress: string;

  statusHeld: string;
  statusConfirmed: string;
  statusCompleted: string;
  statusNoShow: string;
  statusDeclined: string;
  statusExpired: string;
  statusCancelled: string;
  byCustomer: string;
  byBusiness: string;

  calendarTitle: string;
  calendarText: string;
  listTitle: string;
  listText: string;
  recordTitle: string;
  tabAhead: string;
  tabRequests: string;
  tabDone: string;
  tabFellThrough: string;
  tabAll: string;
  emptyTitle: string;
  emptyText: string;
  sectionVisit: string;
  sectionTime: string;

  actionNew: string;
  actionAccept: string;
  actionDecline: string;
  actionMove: string;
  actionAddress: string;
  actionCancel: string;
  actionDone: string;
  actionNoShow: string;
  confirmDeclineTitle: string;
  confirmDeclineText: string;
  confirmCancelTitle: string;
  confirmCancelText: string;

  errorPast: string;
  errorBegun: (customer: string) => string;
  errorNotYet: (customer: string) => string;
  errorLapsed: (customer: string) => string;
  errorArea: string;
  errorAddress: string;
  errorOurPlace: string;
  errorPhone: string;
  errorReach: string;
  errorSamePlace: string;
  errorTaken: (person: string) => string;
  errorTakenBy: (person: string, customer: string, from: string, to: string) => string;
  errorTravel: (person: string) => string;
  errorCannot: (person: string, service: string) => string;
  errorWithdrawn: (service: string) => string;
  errorAgain: string;
  errorRefused: string;

  summaryNew: (customer: string, when: string, person: string) => string;
  summaryAccepted: (who: string) => string;
  summaryDeclined: (who: string) => string;
  summaryMoved: (customer: string, when: string, person: string) => string;
  summaryAddress: (customer: string) => string;
  summaryCancelled: (customer: string, when: string, byCustomer: boolean) => string;
  summaryDone: (who: string) => string;
  summaryNoShow: (who: string) => string;
  /** "Vera Moos, 16 Jun, 10:00" in a sentence about several. */
  named: (customer: string, when: string) => string;

  widgetToday: string;
  widgetTodayEmpty: string;
  widgetRequests: string;
  widgetRequestsEmpty: string;
  answerBy: (when: string) => string;
  badge: (count: number) => string;
};

export const CALENDAR_LABELS: CalendarLabels = {
  title: 'Calendar',
  group: 'Sales',
  text: 'Who comes or is visited, when and by whom.',

  permRead: 'View appointments',
  permCreate: 'Make appointments',
  permAnswer: 'Accept and decline requests',
  permMove: 'Move appointments',
  permEdit: 'Change addresses',
  permCancel: 'Cancel appointments',
  permClose: 'Record what became of a visit',

  one: 'appointment',
  many: 'appointments',

  fieldCustomer: 'Customer',
  fieldCustomerId: 'Customer ID',
  fieldPhone: 'Telephone',
  fieldEmail: 'Email',
  fieldAddress: 'Address and way in',
  fieldArea: 'Area',
  fieldService: 'Service',
  fieldPerson: 'Assigned to',
  fieldStart: 'Start',
  fieldEnd: 'End',
  fieldBefore: 'Blocked before',
  fieldAfter: 'Blocked after',
  fieldStatus: 'State',
  fieldUntil: 'Answer by',
  fieldCancelledBy: 'Cancelled by',
  unitMinutes: 'min',
  helpPhone: 'A number or an email address, so that you can reach them.',
  helpArea: 'For a visit at the customer.',
  helpAddress: 'For a visit at the customer: street, floor, door code, parking. Nothing about health.',

  statusHeld: 'Requested',
  statusConfirmed: 'Confirmed',
  statusCompleted: 'Done',
  statusNoShow: 'Nobody there',
  statusDeclined: 'Declined',
  statusExpired: 'Not answered in time',
  statusCancelled: 'Cancelled',
  byCustomer: 'the customer',
  byBusiness: 'us',

  calendarTitle: 'Calendar',
  calendarText: 'A dashed appointment is a request that waits for an answer. Hatched time is blocked around a visit.',
  listTitle: 'All appointments',
  listText: 'Also what was declined, cancelled or not answered in time.',
  recordTitle: 'Appointment',
  tabAhead: 'Confirmed',
  tabRequests: 'Requests',
  tabDone: 'Done',
  tabFellThrough: 'Fell through',
  tabAll: 'All',
  emptyTitle: 'No appointments yet',
  emptyText: 'An appointment appears here as soon as a customer asks for one or you make one.',
  sectionVisit: 'The visit',
  sectionTime: 'Time',

  actionNew: 'New appointment',
  actionAccept: 'Accept',
  actionDecline: 'Decline',
  actionMove: 'Move',
  actionAddress: 'Change address',
  actionCancel: 'Cancel appointment',
  actionDone: 'Mark as done',
  actionNoShow: 'Nobody was there',
  confirmDeclineTitle: 'Decline this request?',
  confirmDeclineText: 'Its time becomes free at once. This cannot be undone: the customer would have to ask again.',
  confirmCancelTitle: 'Cancel this appointment?',
  confirmCancelText: 'Its time becomes free at once. This cannot be undone: it would have to be booked again.',

  errorPast: 'This time has passed. Pick one that is still to come.',
  errorBegun: (customer) => `The appointment of ${customer} has begun. Mark it as done, or that nobody was there.`,
  errorNotYet: (customer) => `The appointment of ${customer} has not begun yet.`,
  errorLapsed: (customer) => `The request of ${customer} was not answered in time. Its time is free again; make a new appointment instead.`,
  errorArea: 'Say in which area the visit is.',
  errorAddress: 'A visit at the customer needs an address.',
  errorOurPlace: 'This appointment is at your place, so no address is kept for it.',
  errorPhone: 'Give a number with at least five digits.',
  errorReach: 'Give a telephone number or an email address.',
  errorSamePlace: 'It stands there already.',
  errorTaken: (person) => `${person} is taken then. Pick another time or somebody else.`,
  errorTakenBy: (person, customer, from, to) => `${person} is with ${customer} then, blocked from ${from} to ${to}. Pick another time or somebody else.`,
  errorTravel: (person) => `${person} cannot get there in time from the visit before, or on to the next one. Pick another time or somebody else.`,
  errorCannot: (person, service) => `${person} does not do this: ${service}. Pick somebody else.`,
  errorWithdrawn: (service) => `This is no longer offered: ${service}. Pick another one.`,
  errorAgain: 'Somebody else was booking at the same moment. Please try once more.',
  errorRefused: 'This was not accepted, and nothing was changed. Load the page again and look once more.',

  summaryNew: (customer, when, person) => `Booked ${customer} for ${when} with ${person}`,
  summaryAccepted: (who) => `Accepted ${who}`,
  summaryDeclined: (who) => `Declined ${who}`,
  summaryMoved: (customer, when, person) => `Moved ${customer} to ${when} with ${person}`,
  summaryAddress: (customer) => `Changed the address of ${customer}`,
  summaryCancelled: (customer, when, byCustomer) => `Cancelled ${customer}, ${when}, by ${byCustomer ? 'the customer' : 'us'}`,
  summaryDone: (who) => `Marked as done: ${who}`,
  summaryNoShow: (who) => `Nobody was there: ${who}`,
  named: (customer, when) => `${customer}, ${when}`,

  widgetToday: 'Today',
  widgetTodayEmpty: 'No appointments today.',
  widgetRequests: 'Requests to answer',
  widgetRequestsEmpty: 'No request waits for an answer.',
  answerBy: (when) => `Answer by ${when}`,
  badge: (count) => `${count} to answer`,
};
