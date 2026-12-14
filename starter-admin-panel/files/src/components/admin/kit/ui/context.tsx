'use client';

import { createContext, useContext, useMemo, type ReactNode } from 'react';

import type { AdminActs, Frame } from '../frame';
import { ADMIN_LABELS, type AdminLabels } from '../labels';
import { formats, type Formats } from './format';

type Admin = AdminActs & { frame: Frame; labels: AdminLabels; format: Formats };

const AdminContext = createContext<Admin | null>(null);

/** A host wraps the shell in this. `labels` replaces single texts; everything else comes from the host. */
export function AdminProvider({ frame, acts, labels, children }: { frame: Frame; acts: AdminActs; labels?: Partial<AdminLabels>; children: ReactNode }) {
  const { locale, currency, timeZone, now } = frame;
  const value = useMemo<Admin>(
    () => {
      const merged = { ...ADMIN_LABELS, ...labels };
      return { ...acts, frame, labels: merged, format: formats({ locale, currency, timeZone, now }, merged) };
    },
    [acts, frame, labels, locale, currency, timeZone, now],
  );
  return <AdminContext value={value}>{children}</AdminContext>;
}

/** Everything a screen acts and speaks with: `go`, `run`, `Link`, `labels`, `format`, `frame`. */
export function useAdmin(): Admin {
  const admin = useContext(AdminContext);
  if (!admin) throw new Error('useAdmin() outside <AdminProvider>');
  return admin;
}
