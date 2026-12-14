/** Runs `work` once everything that asked before it for any of the same keys is done. */
export type InTurn = <T>(keys: readonly string[], work: () => Promise<T>) => Promise<T>;

/**
 * Lets actions on the same record go one after another, so the second one reads what the first one wrote. A place in
 * every queue is taken in one step, which makes everybody wait only for those who came earlier: two actions on the same
 * rows in another order can never wait for each other.
 *
 * This holds inside one process. Between two servers it is the source that decides (`seen` in admin-types.ts), and so it
 * does after a minute: an action that never ends must not hold its record until the next restart.
 */
const LONGEST_WAIT = 60_000;

export function createTurns(): InTurn {
  const last = new Map<string, Promise<void>>();
  return async (keys, work) => {
    const earlier = keys.flatMap((key) => last.get(key) ?? []);
    let leave = () => {};
    const mine = new Promise<void>((resolve) => {
      leave = resolve;
    });
    for (const key of keys) last.set(key, mine);
    if (earlier.length > 0) {
      let timer: ReturnType<typeof setTimeout> | undefined;
      const enough = new Promise<void>((resolve) => {
        timer = setTimeout(resolve, LONGEST_WAIT);
      });
      await Promise.race([Promise.all(earlier), enough]);
      clearTimeout(timer);
    }
    try {
      return await work();
    } finally {
      leave();
      for (const key of keys) if (last.get(key) === mine) last.delete(key);
    }
  };
}
