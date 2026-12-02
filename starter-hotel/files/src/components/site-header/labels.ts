export type SiteHeaderLabels = {
  /** The skip link's text, shown when it receives focus. */
  skip: string;
  /** The navigation landmark's name. */
  nav: string;
  /** The mobile menu button's text. */
  menu: string;
  /** The name of the drawer's close button. */
  close: string;
  /**
   * The language switcher's name (2.1.0). Optional, so a complete 2.0 label set keeps compiling; without it the
   * header falls back to the English default.
   */
  language?: string;
};

export const SITE_HEADER_LABELS: Required<SiteHeaderLabels> = {
  skip: 'Skip to content',
  nav: 'Main',
  menu: 'Menu',
  close: 'Close menu',
  language: 'Language',
};
