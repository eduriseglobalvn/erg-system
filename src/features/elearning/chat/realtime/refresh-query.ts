import type { QueryClient, QueryKey } from "@tanstack/react-query";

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
