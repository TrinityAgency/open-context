import type { ReactNode } from 'react';

import { Icon } from '../ui/icon';

/** One line above a page that does not show everything there is. */
export function Notice({ children }: { children: ReactNode }) {
  return (
    <p className="flex items-start gap-2 border-t border-adm-line bg-adm-warn-tint px-4 py-2 text-[12px] leading-5 text-adm-warn @xl:px-6">
      <Icon name="alert" size={14} className="mt-[3px]" />
      <span className="min-w-0">{children}</span>
    </p>
  );
}
