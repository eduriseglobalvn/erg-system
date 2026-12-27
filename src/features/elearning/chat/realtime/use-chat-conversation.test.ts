import { QueryObserver } from "@tanstack/react-query";
import { act } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { chatKeys, type ChatConversation, type ChatMessage } from "../api/chat-api";
import { createFakeRealtime, manualQuery, renderWithClient } from "@/test/fake-realtime";
import { useChatConversation } from "./use-chat-conversation";

const holder = vi.hoisted(() => ({ fake: null as unknown }));
vi.mock("@/lib/realtime/realtime-client", () => ({
  realtimeClient: () => (holder.fake as { client: unknown }).client,
}));
vi.mock("@/platform/auth/api/auth-storage", () => ({ getAuthScope: () => ({ accountId: "me" }) }));

let fake: ReturnType<typeof createFakeRealtime>;
beforeEach(() => {
  vi.useFakeTimers();
  fake = createFakeRealtime();
  holder.fake = fake;
});
afterEach(() => vi.useRealTimers());

const message = (id: string, extra: Partial<ChatMessage> = {}) =>
  ({ id, conversationId: "c1", reactions: [], myReaction: null, link: null, ...extra }) as ChatMessage;

const mount = (id: string | null = "c1") => renderWithClient((current: string | null) => useChatConversation(current), id);
const messages = (client: ReturnType<typeof mount>["client"]) => client.getQueryData<ChatMessage[]>(chatKeys.messages("c1"));

describe("useChatConversation", () => {
  it("messageFrameAppendsOnceEvenIfDuplicated", () => {
    const { client } = mount();
    client.setQueryData(chatKeys.messages("c1"), [message("m1")]);
    fake.frame("chat:c1", "message", message("m2", { link: { type: "lesson" } }));
    fake.frame("chat:c1", "message", message("m2"));
    expect(messages(client)?.map((m) => m.id)).toEqual(["m1", "m2"]);
    expect(messages(client)?.[1].link).toEqual({ type: "lesson" });
  });

  it("leaves a history that was never loaded alone", () => {
    const { client } = mount();
    fake.frame("chat:c1", "message", message("m1"));
    expect(messages(client)).toBeUndefined();
  });

  it("a history fetch already in flight does not lose a new message", async () => {
    vi.useRealTimers();
    const { client } = mount();
    const server = [message("m1")];
    let release = () => {};
    const observer = new QueryObserver(client, {
      queryKey: chatKeys.messages("c1"),
      queryFn: () => {
        const snapshot = [...server];
        return new Promise<ChatMessage[]>((resolve) => { release = () => resolve(snapshot); });
      },
    });
    const stop = observer.subscribe(() => {});
    release();
    await vi.waitFor(() => expect(messages(client)).toHaveLength(1));
    void observer.refetch();
    const stale = release;
    server.push(message("m2"));
    fake.frame("chat:c1", "message", message("m2"));
    stale();
    await vi.waitFor(() => expect(release).not.toBe(stale));
    expect(messages(client)?.map((m) => m.id)).toEqual(["m1", "m2"]);
    release();
    await vi.waitFor(() => expect(client.isFetching()).toBe(0));
    expect(messages(client)?.map((m) => m.id)).toEqual(["m1", "m2"]);
    stop();
  });

  it("reaction updates the counts, and myReaction only for my own", () => {
    const { client } = mount();
    client.setQueryData(chatKeys.messages("c1"), [message("m1")]);
    fake.frame("chat:c1", "reaction", { messageId: "m1", userId: "other", on: true, emoji: "😂", reactions: [{ emoji: "😂", count: 1 }] });
    expect(messages(client)?.[0]).toMatchObject({ reactions: [{ emoji: "😂", count: 1 }], myReaction: null });
    fake.frame("chat:c1", "reaction", { messageId: "m1", userId: "me", on: true, emoji: "👍", reactions: [{ emoji: "😂", count: 1 }, { emoji: "👍", count: 1 }] });
    expect(messages(client)?.[0]).toMatchObject({ myReaction: "👍" });
    fake.frame("chat:c1", "reaction", { messageId: "m1", userId: "me", on: false, emoji: "", reactions: [{ emoji: "😂", count: 1 }] });
    expect(messages(client)?.[0]).toMatchObject({ reactions: [{ emoji: "😂", count: 1 }], myReaction: null });
  });

  it("read moves that participant's marker in the conversation lists", () => {
    const { client } = mount();
    const conversation = {
      id: "c1",
      participants: [{ userId: "u1", lastReadMessageId: null }, { userId: "me", lastReadMessageId: null }],
    } as unknown as ChatConversation;
    client.setQueryData(chatKeys.conversations(), [conversation]);
    client.setQueryData(chatKeys.supportQueue({}), [conversation]);
    fake.frame("chat:c1", "read", { userId: "u1", messageId: "m9" });
    for (const key of [chatKeys.conversations(), chatKeys.supportQueue({})]) {
      expect(client.getQueryData<ChatConversation[]>(key)?.[0].participants.map((p) => p.lastReadMessageId))
        .toEqual(["m9", null]);
    }
  });

  it.each([["list", chatKeys.conversations()], ["support queue", chatKeys.supportQueue({})]])(
    "a %s fetch in flight does not restore the old read marker", async (_name, key) => {
      vi.useRealTimers();
      const { client } = mount();
      let marker: string | null = null;
      const query = manualQuery(client, key, () => [{ id: "c1", participants: [{ userId: "u1", lastReadMessageId: marker }] }]);
      const read = () => client.getQueryData<ChatConversation[]>(key)?.[0]?.participants[0]?.lastReadMessageId;
      query.fetches[0]!();
      await vi.waitFor(() => expect(read()).toBeNull());
      query.refetch();
      const stale = query.fetches.at(-1)!;
      marker = "m9";
      fake.frame("chat:c1", "read", { userId: "u1", messageId: "m9" });
      stale();
      await vi.waitFor(() => expect(query.fetches).toHaveLength(3));
      expect(read()).toBe("m9");
      query.fetches[2]!();
      await vi.waitFor(() => expect(client.isFetching()).toBe(0));
      expect(read()).toBe("m9");
      query.stop();
    });

  it("refetches the history when the socket (re)opens", async () => {
    const { client } = mount();
    client.setQueryData(chatKeys.messages("c1"), [message("m1")]);
    const invalidate = vi.spyOn(client, "invalidateQueries");
    const cancel = vi.spyOn(client, "cancelQueries").mockResolvedValue();
    fake.status("chat:c1", "open");
    expect(cancel).toHaveBeenCalledWith({ queryKey: chatKeys.messages("c1") });
    await act(async () => {});
    expect(invalidate).toHaveBeenCalledWith({ queryKey: chatKeys.messages("c1") });
  });

  it("typingExpiresAfterFourSeconds", () => {
    const { result } = mount();
    fake.frame("chat:c1", "typing", { userId: "u1" });
    fake.frame("chat:c1", "typing", { userId: "me" });
    expect(result.current.typingUserIds).toEqual(["u1"]);
    act(() => void vi.advanceTimersByTime(3_000));
    fake.frame("chat:c1", "typing", { userId: "u1" });
    act(() => void vi.advanceTimersByTime(3_999));
    expect(result.current.typingUserIds).toEqual(["u1"]);
    act(() => void vi.advanceTimersByTime(1));
    expect(result.current.typingUserIds).toEqual([]);
  });

  it("a message ends its sender's typing, not someone else's", () => {
    const { result } = mount();
    fake.frame("chat:c1", "typing", { userId: "u1" });
    fake.frame("chat:c1", "typing", { userId: "u2" });
    fake.frame("chat:c1", "message", { ...message("m1"), senderId: "u1" });
    expect(result.current.typingUserIds).toEqual(["u2"]);
  });

  it("does not carry typing into another conversation", () => {
    const view = mount();
    fake.frame("chat:c1", "typing", { userId: "u1" });
    view.rerender("c2");
    expect(view.result.current.typingUserIds).toEqual([]);
  });

  it("sendTyping sends at most once per two seconds", () => {
    const { result } = mount();
    result.current.sendTyping();
    result.current.sendTyping();
    expect(fake.send).toHaveBeenCalledTimes(1);
    expect(fake.send).toHaveBeenCalledWith("chat:c1", "typing", {});
    vi.advanceTimersByTime(2_000);
    result.current.sendTyping();
    expect(fake.send).toHaveBeenCalledTimes(2);
  });

  it("unsubscribeOnUnmount, and follows nothing without an id", () => {
    const view = mount();
    view.unmount();
    expect(fake.topics.size).toBe(0);
    mount(null).result.current.sendTyping();
    expect(fake.topics.size).toBe(0);
    expect(fake.send).not.toHaveBeenCalled();
  });
});
