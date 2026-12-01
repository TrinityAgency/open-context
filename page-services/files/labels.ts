export type ServicesLabels = {
  /** The breadcrumb trail's first link, to the home page. */
  home: string;
  /** The navigation name of the links to the previous and the next service. */
  pager: string;
  /** Above the previous service's title. */
  previous: string;
  /** Above the next service's title. */
  next: string;
};

export const SERVICES_LABELS: ServicesLabels = {
  home: 'Home',
  pager: 'More services',
  previous: 'Previous',
  next: 'Next',
};
