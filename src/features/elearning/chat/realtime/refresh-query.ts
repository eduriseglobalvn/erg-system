import type { Query, QueryClient, QueryKey } from "@tanstack/react-query";

/**
 * Refetches, dropping a request already in flight: it may have been answered before the change we heard about.
 * `patch` runs after that cancel, which would otherwise revert it.
 */
export function refreshQuery(queryClient: QueryClient, queryKey: QueryKey, patch?: () => void) {
  void queryClient.cancelQueries({ queryKey }).then(() => {
    patch?.();
    return queryClient.invalidateQueries({ queryKey });
  });
}

/** Applies a live change to the cache; if a fetch is in flight it would overwrite it, so that one is redone. */
export function patchQuery(queryClient: QueryClient, queryKey: QueryKey, patch: () => void) {
  if (queryClient.isFetching({ queryKey })) refreshQuery(queryClient, queryKey, patch);
  else patch();
}

const REFRESH_GAP_MS = 2_000;
// Per client, the keys refreshed less than REFRESH_GAP_MS ago; true: asked for again since.
const recent = new WeakMap<QueryClient, Map<string, boolean>>();

/**
 * `refreshQuery` for what a busy group sets off in every open client, for each message and each reader: at once the first
 * time, then at most once per REFRESH_GAP_MS. A cancelled request still counts against the user's request limit.
 */
export function refreshSoon(queryClient: QueryClient, queryKey: QueryKey) {
  const keys = recent.get(queryClient) ?? new Map<string, boolean>();
  recent.set(queryClient, keys);
  const hash = JSON.stringify(queryKey);
  if (keys.has(hash)) {
    keys.set(hash, true);
    return;
  }
  keys.set(hash, false);
  refreshQuery(queryClient, queryKey);
  setTimeout(() => {
    const again = keys.get(hash);
    keys.delete(hash);
    if (again) refreshSoon(queryClient, queryKey);
  }, REFRESH_GAP_MS);
}

/** `patchQuery` for lists: the fetch it cancels is redone through `refreshSoon`. A first load is not cancelled for each patch. */
export function patchLists<T>(queryClient: QueryClient, queryKey: QueryKey, patch: (list: T) => T) {
  const apply = () => queryClient.setQueriesData<T>({ queryKey }, (list) => list && patch(list));
  if (!queryClient.isFetching({ queryKey })) return void apply();
  const loaded = { queryKey, predicate: (query: Query) => query.state.data !== undefined };
  void queryClient.cancelQueries(loaded).then(() => {
    apply();
    refreshSoon(queryClient, queryKey);
  });
}
