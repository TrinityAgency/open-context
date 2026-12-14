'use client';

import { createContext, useContext } from 'react';

/** What a page may ask of the shell around it. */
export type Shell = { openPalette(): void };

export const ShellContext = createContext<Shell>({ openPalette: () => {} });

export const useShell = (): Shell => useContext(ShellContext);
