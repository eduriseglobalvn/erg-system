import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { applyPresence, applySnapshot, resetPresence, usePresence } from "./presence-store";

afterEach(() => resetPresence());

describe("presence store", () => {
  it("snapshotThenOfflineUpdatesPresence", () => {
    const { result } = renderHook(() => usePresence("u1"));
    expect(result.current).toEqual({ online: false });

    act(() => applySnapshot([{ userId: "u1", lastSeenAt: null }]));
    expect(result.current).toEqual({ online: true });

    act(() => applyPresence({ userId: "u1", online: false, lastSeenAt: "2026-12-22T01:00:00Z" }));
    expect(result.current).toEqual({ online: false, lastSeenAt: "2026-12-22T01:00:00Z" });
  });

  it("a new snapshot drops people who are no longer listed", () => {
    const { result } = renderHook(() => usePresence("u1"));
    act(() => applySnapshot([{ userId: "u1" }]));
    act(() => applySnapshot([]));
    expect(result.current.online).toBe(false);
  });
});
