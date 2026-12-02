export type StaySearchLabels = {
  /** The section's heading (read by screen readers only in the `bar` layout), unless you pass `title`. */
  title: string;
  arrival: string;
  departure: string;
  adults: string;
  children: string;
  room: string;
  /** The room choice's first option, which sends no room. */
  anyRoom: string;
  /** The button. */
  submit: string;
  /** Read after the button's text when `newTab` is set, in brackets. */
  newTab: string;
  /** A date is empty or no calendar date. */
  missing: string;
  /** The arrival is before today (on the guest's own clock). */
  arrivalPast: string;
  /** The departure is on or before the arrival. */
  departureNotAfter: string;
};

export const STAY_SEARCH_LABELS: StaySearchLabels = {
  title: 'Check availability',
  arrival: 'Arrival',
  departure: 'Departure',
  adults: 'Adults',
  children: 'Children',
  room: 'Room',
  anyRoom: 'Any room',
  submit: 'Show availability',
  newTab: 'opens in a new tab',
  missing: 'Choose an arrival and a departure date.',
  arrivalPast: 'The arrival date has passed. Choose today or a later date.',
  departureNotAfter: 'The departure must be at least one day after the arrival.',
};
