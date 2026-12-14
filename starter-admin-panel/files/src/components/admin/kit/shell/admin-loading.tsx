'use client';

import { useSyncExternalStore } from 'react';

import { ADMIN_LABELS, type AdminLabels } from '../labels';
import { Bone } from '../ui/primitives';
import type { AdminLayout } from './admin-app';
import { LOOK_SCRIPT, useLook } from './look';

const still = () => () => {};
const ROWS = [64, 48, 72, 56, 40, 68, 52, 60];

/** The admin before its first page is there: the same lines in the same places, in the person's own theme, holding still. */
export function AdminLoading({ layout = 'sidebar', labels }: { layout?: AdminLayout; labels?: Partial<AdminLabels> }) {
  const { look, attach } = useLook();
  const fromServer = useSyncExternalStore(still, () => false, () => true);
  return (
    <div
      ref={attach}
      data-theme={look.shown}
      data-density={look.density}
      data-nav={layout === 'sidebar' && look.narrow ? 'rail' : layout}
      suppressHydrationWarning
      className="adm group/adm min-h-dvh lg:flex"
    >
      {fromServer ? <script suppressHydrationWarning dangerouslySetInnerHTML={{ __html: LOOK_SCRIPT }} /> : null}
      {layout === 'top' ? null : (
        <div className="sticky top-0 hidden h-dvh w-[232px] shrink-0 border-r bg-adm-alt group-data-[nav=rail]/adm:w-14 lg:block">
          <div className="flex h-12 items-center gap-2.5 border-b px-4"><Bone className="h-6 w-6 shrink-0" /><Bone className="w-24 group-data-[nav=rail]/adm:hidden" /></div>
          <div className="flex flex-col gap-5 px-4 py-4">
            {ROWS.map((width, i) => <div key={i} className="flex items-center gap-2.5"><Bone className="h-4 w-4 shrink-0" /><span className="block group-data-[nav=rail]/adm:hidden" style={{ width: `${width}%` }}><Bone /></span></div>)}
          </div>
        </div>
      )}
      <main aria-busy="true" className="relative min-w-0 flex-1">
        <h1 className="adm-sr">{labels?.shellLoading ?? ADMIN_LABELS.shellLoading}</h1>
        <div className="flex h-12 items-center justify-between border-b px-4 sm:px-6"><Bone className="w-28" /><Bone className="h-7 w-7 rounded-full" /></div>
        <div className="px-4 pt-6 pb-5 sm:px-6"><Bone className="h-5 w-40" /><Bone className="mt-3 w-64 max-w-full" /></div>
        <div className="border-t">
          {ROWS.map((width, i) => <div key={i} className="flex h-10 items-center border-b px-4 sm:px-6"><span className="block" style={{ width: `${width}%` }}><Bone /></span></div>)}
        </div>
      </main>
    </div>
  );
}
