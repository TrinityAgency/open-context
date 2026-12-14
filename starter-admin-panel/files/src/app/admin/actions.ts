'use server';

import type { ActionCall } from '@/components/admin/kit/conductor/conduct';
import { adminActions } from '@/components/admin/kit/hosts/next/actions';
import { admin } from '@/components/admin/modules';
import { getUser } from './user';

// Whatever this file exports can be called by anyone on the internet. adminActions() asks getUser() on every call and
// refuses when nobody is signed in; the door in the conductor then checks the role, the row and the input.
const server = adminActions(admin, getUser);

export async function run(call: ActionCall) {
  return server.run(call);
}

export async function search(words: string) {
  return server.search(words);
}
