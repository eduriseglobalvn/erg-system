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
