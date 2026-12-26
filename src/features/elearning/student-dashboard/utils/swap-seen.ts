// Its own file: the Noel train and the New Year banner both count with it, and importing it must not pull the other in.

/** Returns the count seen last time (null on a first visit or without storage) and remembers the new one. */
export function swapSeen(key: string, done: number): number | null {
  try {
    const seen = sessionStorage.getItem(key);
    sessionStorage.setItem(key, String(done));
    return seen === null ? null : Number(seen);
  } catch {
    return null;
  }
}
