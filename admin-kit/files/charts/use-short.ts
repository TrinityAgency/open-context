'use client';

import type { NumberFormat } from '../admin-types';
import { useAdmin } from '../ui/context';

/**
 * A figure in its short form: "€1.5K". A server and a browser may disagree on the letter ("1.5k"), so an element that
 * shows this on the first paint carries suppressHydrationWarning.
 */
export function useShort(): (value: number, numbers: NumberFormat) => string {
  const { format } = useAdmin();
  return (value, numbers) => format.figure(value, numbers, true);
}
