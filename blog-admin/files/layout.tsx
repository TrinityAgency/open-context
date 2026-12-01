import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { LOCALE, META } from './content';

// Every page of the dashboard is drawn per request (it reads the session and the store) and is never indexed.
export const dynamic = 'force-dynamic';

export const metadata: Metadata = META[LOCALE];

export default function AdminLayout({ children }: { children: ReactNode }) {
  return children;
}
