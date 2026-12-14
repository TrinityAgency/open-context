import type { IconName } from '../admin-types';
import type { AdminLabels } from '../labels';
import type { SetLook } from './look';
import { fill } from './text';

/** A command of the shell itself, found in the palette when it is typed for. */
export type Choice = { id: string; title: string; icon: IconName; words: string; choose(): void };

export function shellChoices(setLook: SetLook, labels: AdminLabels, signOut: (() => void) | undefined): Choice[] {
  const theme = (value: 'system' | 'light' | 'dark', name: string, icon: IconName): Choice => ({
    id: `look:theme:${value}`, title: fill(labels.paletteThemeTo, { name }), icon, words: labels.paletteLook, choose: () => setLook({ theme: value }),
  });
  const rows = (value: 'comfortable' | 'compact', name: string): Choice => ({
    id: `look:rows:${value}`, title: fill(labels.paletteDensityTo, { name }), icon: 'list', words: labels.paletteLook, choose: () => setLook({ density: value }),
  });
  return [
    theme('light', labels.themeLight, 'sun'),
    theme('dark', labels.themeDark, 'moon'),
    theme('system', labels.themeSystem, 'settings'),
    rows('comfortable', labels.themeComfortable),
    rows('compact', labels.themeCompact),
    ...(signOut ? [{ id: 'look:out', title: labels.shellSignOut, icon: 'log-out' as const, words: '', choose: signOut }] : []),
  ];
}
