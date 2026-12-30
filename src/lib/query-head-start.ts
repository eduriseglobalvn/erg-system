/**
 * A request sent before the screen that needs it has mounted, while its code is still loading. The screen's own
 * loader then takes the same promise, once, instead of sending the request again.
 * The result is deliberately not written to the query cache here: a cache update in the middle of the screen's first
 * render made React render the whole screen a second time, which on a slow phone cost more than the request saved.
 */
type HeadStart = { owner: string; startedAt: number; promise: Promise<unknown> };

export const HEAD_START_MAX_AGE_MS = 10_000;
const headStarts = new Map<string, HeadStart>();

export function startEarly<T>(name: string, owner: string, load: () => Promise<T>): Promise<T> {
  // Route loaders run more than once around sign-in: the request already on its way is the one to keep.
  const waiting = headStarts.get(name);
  if (waiting && waiting.owner === owner && Date.now() - waiting.startedAt <= HEAD_START_MAX_AGE_MS) return waiting.promise as Promise<T>;
  const promise = load();
  // The screen may never mount and take it: a failure must not surface as an unhandled rejection.
  promise.catch(() => undefined);
  headStarts.set(name, { owner, startedAt: Date.now(), promise });
  return promise;
}

/** The early request for `name` if `owner` started it within the last 10 seconds. Each one is handed out once. */
export function takeEarly<T>(name: string, owner: string | null | undefined): Promise<T> | undefined {
  const entry = headStarts.get(name);
  if (!entry) return undefined;
  headStarts.delete(name);
  if (!owner || entry.owner !== owner || Date.now() - entry.startedAt > HEAD_START_MAX_AGE_MS) return undefined;
  return entry.promise as Promise<T>;
}
