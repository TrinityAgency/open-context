// Where an amount may stand in a text after all. next.config.ts reads this file before Next starts, so it imports
// nothing: a list of paths, and only that.

/**
 * The paths of the amounts `pnpm test` and `pnpm build` report (`rooms[0].description.en`, `TEXT.de.home.hero.lead`).
 * Empty, every amount stops them: prices come from the booking engine, live (H2). List a path only for a price you
 * state on purpose (a fixed fee for an extra) and keep it current, since a path that moves is refused again.
 */
export const ALLOWED_AMOUNTS: string[] = [];
