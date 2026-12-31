import { QueryClient } from "@tanstack/react-query";
import { act } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createFakeRealtime, manualQuery, renderWithClient } from "@/test/fake-realtime";
import { chatKeys, markRead } from "../api/chat-api";
import { refreshSoon } from "./refresh-query";
import { useChatConversation } from "./use-chat-conversation";
import { useInboxRealtime } from "./use-inbox-realtime";
import { useMarkRead } from "./use-mark-read";

const holder = vi.hoisted(() => ({ fake: null as unknown }));
vi.mock("@/lib/realtime/realtime-client", () => ({
  realtimeClient: () => (holder.fake as { client: unknown }).client,
}));
vi.mock("../api/chat-api", async (original) => ({ ...(await original<object>()), markRead: vi.fn(async () => true) }));

let fake: ReturnType<typeof createFakeRealtime>;
beforeEach(() => {
  vi.useFakeTimers();
  fake = createFakeRealtime();
  holder.fake = fake;
});
afterEach(() => vi.useRealTimers());

const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

describe("refreshSoon", () => {
  it("refetches at once, then once for everything asked within the gap", async () => {
    const client = new QueryClient();
    const query = manualQuery(client, ["list"], () => 1);
    query.fetches[0]!();
    await wait(0);
    for (let i = 0; i < 10; i++) refreshSoon(client, ["list"]);
    await wait(0);
    expect(query.fetches).toHaveLength(2);
    await wait(2_000);
    expect(query.fetches).toHaveLength(3);
    await wait(10_000);
    expect(query.fetches).toHaveLength(3);
    query.stop();
  });

  it("a group message read by thirty members reloads the list twice, not once per reader", async () => {
    const client = new QueryClient();
    const list = [{ id: "c1", participants: Array.from({ length: 30 }, (_, i) => ({ userId: `u${i}`, lastReadMessageId: null })) }];
    const query = manualQuery(client, chatKeys.conversations(), () => list);
    query.fetches[0]!();
    renderWithClient(() => { useInboxRealtime(true); useChatConversation("c1"); }, undefined, client);
    await wait(0);
    fake.frame("inbox:me", "conversation", { conversationId: "c1", unreadDelta: 1 });
    for (let i = 0; i < 30; i++) {
      await wait(20);
      fake.frame("chat:c1", "read", { userId: `u${i}`, messageId: "m1" });
    }
    await wait(5_000);
    expect(query.fetches).toHaveLength(3); // the first load and two reloads
    query.stop();
  });
});

it("marks a message read once, not again on every return to the tab", async () => {
  renderWithClient(() => useMarkRead("lms", "c1", "m1"), undefined);
  await wait(0);
  document.dispatchEvent(new Event("visibilitychange"));
  document.dispatchEvent(new Event("visibilitychange"));
  await wait(0);
  expect(markRead).toHaveBeenCalledTimes(1);
});
