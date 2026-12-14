'use client';

import { useCallback, useState } from 'react';

export type Size = { width: number; height: number };

/**
 * The size of the box a chart is drawn in. Until it is measured (on the server, and for the first paint) `guess` stands
 * in; the drawing is scaled to the box meanwhile, so nothing moves when the real size arrives.
 */
export function useSize(guess: Size): [(node: HTMLElement | null) => (() => void) | undefined, Size] {
  const [size, setSize] = useState(guess);
  const ref = useCallback((node: HTMLElement | null) => {
    if (!node) return undefined;
    const observer = new ResizeObserver(([entry]) => {
      const width = Math.round(entry?.contentRect.width ?? 0);
      const height = Math.round(entry?.contentRect.height ?? 0);
      if (width > 0 && height > 0) setSize((old) => (old.width === width && old.height === height ? old : { width, height }));
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return [ref, size];
}
