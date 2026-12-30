import type { Query } from "@tanstack/react-query";
import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";
import { del, get, set } from "idb-keyval";
import { createErgStore } from "@/platform/offline/erg-idb-store";

// Bump whenever persisted query eligibility or serialized shapes change.
export const QUERY_CACHE_BUSTER = "erg-query-cache-v6";
export const QUERY_CACHE_STORAGE_KEY = `ERG_QUERY_CACHE:${QUERY_CACHE_BUSTER}`;

// Punch state is only true right now: never restore it from disk, even if a query opts in by mistake.
const NEVER_PERSISTED_TIMEKEEPING_QUERIES = new Set(["clock", "today"]);

export function shouldDehydratePersistedQuery(query: Pick<Query, "meta" | "state"> & { queryKey?: readonly unknown[] }) {
  const [root, name] = query.queryKey ?? [];
  if (root === "timekeeping" && typeof name === "string" && NEVER_PERSISTED_TIMEKEEPING_QUERIES.has(name)) return false;
  return query.state.status === "success" && query.meta?.persist === true;
}

// The library default dehydrates paused mutations so they replay after reload. A punch queued offline must not be sent later.
export function shouldDehydratePersistedMutation() {
  return false;
}

export function queryCacheScopeKey(scope: { portal: string; workspace?: string; tenantId: string; accountId: string }) {
  const portalScope = scope.workspace ? `${scope.portal}:${scope.workspace}` : scope.portal;
  return `${portalScope}:${scope.tenantId}:${scope.accountId}`;
}

type AsyncStorage = {
  getItem: (key: string) => Promise<string | undefined>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
};

function memoryStorage(scopeKey: () => string, onWrite?: (scopeKey: string) => void): AsyncStorage {
  const values = new Map<string, string>();
  return {
    getItem: async () => values.get(scopeKey()),
    setItem: async (_key, next) => {
      const scope = scopeKey();
      onWrite?.(scope);
      values.set(scope, next);
    },
    removeItem: async () => { values.delete(scopeKey()); },
  };
}

function indexedDbStorage(scopeKey: () => string, onWrite?: (scopeKey: string) => void): AsyncStorage {
  const store = createErgStore("query-cache");
  const key = () => `ERG_QUERY_CACHE:${scopeKey()}`;
  // Used when IndexedDB refuses (private mode, quota): the same scopes, kept for this page only.
  const fallback = memoryStorage(scopeKey);
  return {
    getItem: async () => {
      try { return (await get<string>(key(), store)) ?? await fallback.getItem(""); } catch { return fallback.getItem(""); }
    },
    setItem: async (_key, value) => {
      onWrite?.(scopeKey());
      try { await set(key(), value, store); } catch { await fallback.setItem("", value); }
    },
    removeItem: async () => {
      try { await del(key(), store); } catch { /* storage is best effort */ }
      await fallback.removeItem("");
    },
  };
}

/**
 * `scope` may be a function, read again on every save. PersistQueryClientProvider subscribes its persister once and
 * ignores later `persistOptions`, so a fixed scope kept saving a signed-in account under the scope of the sign-in page
 * ("...:anonymous"): the first reload after signing in restored nothing and that copy outlived the session.
 * `onWrite` reports each scope saved to, so the caller can delete them when the account changes.
 */
export function createQueryPersister(scope: string | (() => string) = "anonymous", onWrite?: (scopeKey: string) => void) {
  const scopeKey = typeof scope === "function" ? scope : () => scope;
  const storage = typeof indexedDB === "undefined" ? memoryStorage(scopeKey, onWrite) : indexedDbStorage(scopeKey, onWrite);
  return createAsyncStoragePersister({
    storage,
    key: QUERY_CACHE_STORAGE_KEY,
    throttleTime: 1_000,
  });
}

export async function clearPersistedQueryScope(scopeKey: string) {
  if (typeof indexedDB === "undefined") return;
  try {
    await del(`ERG_QUERY_CACHE:${scopeKey}`, createErgStore("query-cache"));
  } catch {
    // Cache is best effort; a storage failure must not block logout.
  }
}
