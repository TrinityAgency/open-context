/** The browser's memory for this admin. It may be closed to us (a frame, a private window): then nothing is kept. */
export function recall(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function keep(key: string, text: string): void {
  try {
    window.localStorage.setItem(key, text);
  } catch {
    // Not kept beyond this page; the caller holds it in memory as long as the page lives.
  }
}
