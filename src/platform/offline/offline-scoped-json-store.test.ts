import { describe, expect, test } from "vitest";

import {
  FallbackScopedJsonStore,
  MemoryScopedJsonStore,
  assertOfflineSafeJson,
} from "@/platform/offline/offline-scoped-json-store";

describe("scoped offline JSON storage", () => {
  test("isolates records by scope and clones values", async () => {
    const store = new MemoryScopedJsonStore();
    const value = { answers: { question: { choiceId: "a" } } } as const;

    await store.set("scope-a", "attempt-1", value);
    const restored = await store.get<typeof value>("scope-a", "attempt-1");
    expect(restored).toEqual(value);
    expect(await store.get("scope-b", "attempt-1")).toBeNull();

    if (restored) (restored.answers.question as { choiceId: string }).choiceId = "changed";
    expect(await store.get<typeof value>("scope-a", "attempt-1")).toEqual(value);
  });

  test("rejects token and credential material before persistence", async () => {
    const store = new MemoryScopedJsonStore();

    expect(() => assertOfflineSafeJson({ accessToken: "never" })).toThrow(/cannot be stored offline/i);
    await expect(store.set("scope-a", "attempt-1", { metadata: { refresh_token: "never" } })).rejects.toThrow();
    expect(await store.list("scope-a")).toEqual([]);
  });

  test("keeps working in memory when IndexedDB rejects every call", async () => {
    const broken = async (): Promise<never> => { throw new DOMException("Internal error."); };
    const store = new FallbackScopedJsonStore({ clear: broken, clearAll: broken, get: broken, list: broken, remove: broken, set: broken });

    expect(await store.get("scope-a", "attempt-1")).toBeNull();
    await store.set("scope-a", "attempt-1", { answers: 1 });
    expect(await store.get("scope-a", "attempt-1")).toEqual({ answers: 1 });
    // Validation errors are not storage failures and still reach the caller.
    await expect(store.set("scope-a", "attempt-2", { password: "never" })).rejects.toThrow(/cannot be stored offline/i);
  });

  test("a passing error after IndexedDB has worked does not abandon the records on disk", async () => {
    const disk = new MemoryScopedJsonStore();
    let failNext = false;
    const flaky = async <T>(call: () => Promise<T>) => {
      if (failNext) { failNext = false; throw new DOMException("Connection to Indexed Database server lost."); }
      return call();
    };
    const store = new FallbackScopedJsonStore({
      clear: (s) => flaky(() => disk.clear(s)), clearAll: () => flaky(() => disk.clearAll()), get: (s, k) => flaky(() => disk.get(s, k)),
      list: (s) => flaky(() => disk.list(s)), remove: (s, k) => flaky(() => disk.remove(s, k)), set: (s, k, v) => flaky(() => disk.set(s, k, v)),
    });

    await store.set("scope-a", "attempt-1", { answers: 1 });
    failNext = true;
    await expect(store.get("scope-a", "attempt-1")).rejects.toThrow(/lost/);
    expect(await store.get("scope-a", "attempt-1")).toEqual({ answers: 1 });
  });
});
