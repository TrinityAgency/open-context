import type { ActionResult, AdminUser } from '../../admin-types';
import type { ActionCall, Conductor } from '../../conductor/conduct';
import type { Hit } from '../../frame';
import { ADMIN_LABELS } from '../../labels';

/** Who is asking: your sign-in, on the server. Null when nobody is signed in. */
export type GetUser = () => Promise<AdminUser | null>;

/**
 * What stands behind the project's two server functions. Anyone on the internet can call those with anything, so the
 * user is asked for anew on every call and never read from the call itself. Nobody signed in: refused.
 */
export function adminActions(admin: Conductor, getUser: GetUser) {
  return {
    async run(call: ActionCall): Promise<ActionResult> {
      const user = await getUser();
      return user ? admin.run(user, call) : { ok: false, message: { ...ADMIN_LABELS, ...admin.labels }.signedOut };
    },
    async search(words: string): Promise<Hit[]> {
      const user = await getUser();
      return user ? admin.search(user, words) : [];
    },
  };
}
