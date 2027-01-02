import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { chatKeys } from "../api/chat-api";
import { createFakeRealtime, manualQuery, renderWithClient } from "@/test/fake-realtime";
import { usePresence } from "./presence-store";
import { useInboxRealtime } from "./use-inbox-realtime";

const holder = vi.hoisted(() => ({ fake: null as unknown }));
vi.mock("@/lib/realtime/realtime-client", () => ({
  realtimeClient: () => (holder.fake as { client: unknown }).client,
}));

let fake: ReturnType<typeof createFakeRealtime>;
beforeEach(() => {
  fake = createFakeRealtime();
  holder.fake = fake;
});

const mount = (enabled = true) => renderWithClient((on: boolean) => useInboxRealtime(on), enabled);

describe("useInboxRealtime", () => {
  it("follows nothing while disabled", () => {
    mount(false);
    expect(fake.topics.size).toBe(0);
  });

  it("feeds snapshot and presence frames into the presence store", () => {
    mount();
    const { result } = renderHook(() => usePresence("u1"));
    fake.frame("inbox:me", "snapshot", { online: [{ userId: "u1", lastSeenAt: null }] });
    expect(result.current.online).toBe(true);
    fake.frame("inbox:me", "presence", { userId: "u1", online: false, lastSeenAt: "2026-12-22T01:00:00Z" });
    expect(result.current).toEqual({ online: false, lastSeenAt: "2026-12-22T01:00:00Z" });
  });

  it("a conversation frame refreshes every list and raises the unread count", async () => {
    const { client } = mount();
    client.setQueryData(chatKeys.unread, 2);
    client.setQueryData(chatKeys.conversations("SUPPORT"), []);
    client.setQueryData(chatKeys.supportQueue({}), []);
    fake.frame("inbox:me", "conversation", { conversationId: "c1", unreadDelta: 1 });
    expect(client.getQueryData(chatKeys.unread)).toBe(3);
    await vi.waitFor(() => expect(client.getQueryState(chatKeys.supportQueue({}))?.isInvalidated).toBe(true));
    await vi.waitFor(() => expect(client.getQueryState(chatKeys.conversations("SUPPORT"))?.isInvalidated).toBe(true));
  });

  it("does not invent an unread count that was never loaded", () => {
    const { client } = mount();
    fake.frame("inbox:me", "conversation", { conversationId: "c1", unreadDelta: 1 });
    expect(client.getQueryData(chatKeys.unread)).toBeUndefined();
  });

  it.each([["a loaded count", true], ["the first load", false]])(
    "an unread fetch in flight does not swallow the increment (%s)", async (_name, loaded) => {
      const { client } = mount();
      let count = 2;
      const query = manualQuery(client, chatKeys.unread, () => count);
      if (loaded) {
        query.fetches[0]!();
        await vi.waitFor(() => expect(client.getQueryData(chatKeys.unread)).toBe(2));
        query.refetch();
      }
      const stale = query.fetches.at(-1)!;
      const started = query.fetches.length;
      count = 3;
      fake.frame("inbox:me", "conversation", { conversationId: "c1", unreadDelta: 1 });
      stale();
      await vi.waitFor(() => expect(query.fetches.length).toBeGreaterThan(started));
      query.fetches.at(-1)!();
      await vi.waitFor(() => expect(client.isFetching()).toBe(0));
      expect(client.getQueryData(chatKeys.unread)).toBe(3);
      query.stop();
    });

  it("unsubscribeOnUnmount and forgets presence", () => {
    const view = mount();
    fake.frame("inbox:me", "snapshot", { online: [{ userId: "u1" }] });
    view.unmount();
    expect(fake.topics.size).toBe(0);
    expect(renderHook(() => usePresence("u1")).result.current.online).toBe(false);
  });
});

it("a locks frame reads the conversations again, so an open room follows the teacher", async () => {
  const { client } = mount();
  client.setQueryData(chatKeys.conversations(), []);
  fake.frame("inbox:me", "locks", {});
  await vi.waitFor(() => expect(client.getQueryState(chatKeys.conversations())?.isInvalidated).toBe(true), { timeout: 3_000 });
});
